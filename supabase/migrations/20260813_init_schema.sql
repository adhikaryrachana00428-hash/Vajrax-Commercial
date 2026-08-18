-- 3D Printing Backend Engine Database Schema & RLS Policies
-- Target: Supabase PostgreSQL

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create Enums
DO $$ BEGIN
    CREATE TYPE quality_preset_enum AS ENUM ('NORMAL', 'PRECISION');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE infill_preset_enum AS ENUM ('DECATIORIVE_15', 'DECORATIVE_15', 'STANDARD_25', 'HEAVY_70');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE color_enum AS ENUM ('WHITE', 'BLACK');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE delivery_type_enum AS ENUM ('LAB_PICKUP', 'PAN_INDIA_SHIPPING');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE order_status_enum AS ENUM (
        'PENDING_ADMIN_APPROVAL',
        'AWAITING_PAYMENT',
        'QUEUED',
        'PRINTING',
        'COMPLETED',
        'CANCELLED'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 1. Create Tables

-- Printers Table
CREATE TABLE IF NOT EXISTS public.printers (
    id INT PRIMARY KEY,
    name TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    current_order_id UUID NULL
);

-- Orders Table
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    stl_file_path TEXT NOT NULL,
    stl_file_name TEXT NOT NULL,
    file_size_mb NUMERIC NOT NULL,
    bounding_box JSONB NOT NULL,
    calculated_weight_grams NUMERIC NOT NULL,
    estimated_print_time_seconds INTEGER NOT NULL,
    quality_preset quality_preset_enum NOT NULL,
    infill_preset infill_preset_enum NOT NULL,
    color color_enum NOT NULL,
    print_cost NUMERIC NOT NULL,
    shipping_cost NUMERIC NOT NULL DEFAULT 0,
    total_price NUMERIC NOT NULL,
    delivery_type delivery_type_enum NOT NULL,
    shipping_address JSONB NULL,
    contact_whatsapp TEXT NOT NULL,
    status order_status_enum NOT NULL DEFAULT 'AWAITING_PAYMENT',
    assigned_printer_id INT NULL REFERENCES public.printers(id) ON DELETE SET NULL,
    estimated_start_time TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add Circular Foreign Key for printers.current_order_id after orders table exists
ALTER TABLE public.printers 
    DROP CONSTRAINT IF EXISTS fk_printers_current_order,
    ADD CONSTRAINT fk_printers_current_order 
    FOREIGN KEY (current_order_id) REFERENCES public.orders(id) ON DELETE SET NULL;

-- 2. Seed Initial 3 Bambu Lab Printers
INSERT INTO public.printers (id, name, is_active)
VALUES 
    (1, 'Bambu Lab P1S #1', true),
    (2, 'Bambu Lab P1S #2', true),
    (3, 'Bambu Lab P1S #3', true)
ON CONFLICT (id) DO UPDATE SET 
    name = EXCLUDED.name,
    is_active = EXCLUDED.is_active;

-- 3. Row Level Security (RLS) Policies

-- Enable RLS
ALTER TABLE public.printers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Helper Function: Check if caller is Admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN (
        (auth.jwt() ->> 'role' = 'admin') OR
        ((auth.jwt() -> 'user_metadata' ->> 'is_admin')::boolean = true) OR
        ((auth.jwt() -> 'app_metadata' ->> 'is_admin')::boolean = true)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Printers Policies
-- All authenticated users can view active printers
CREATE POLICY "Printers are viewable by authenticated users" 
ON public.printers FOR SELECT 
TO authenticated 
USING (true);

-- Only Admins can modify printer status or current order assignment
CREATE POLICY "Printers are updateable by admins only" 
ON public.printers FOR UPDATE 
TO authenticated 
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- Orders Policies
-- Users can read ONLY their own orders (Admins can view all)
CREATE POLICY "Users can view their own orders or admins all" 
ON public.orders FOR SELECT 
TO authenticated 
USING (auth.uid() = user_id OR public.is_admin());

-- Users can insert ONLY their own orders
CREATE POLICY "Users can create their own orders" 
ON public.orders FOR INSERT 
TO authenticated 
WITH CHECK (auth.uid() = user_id);

-- Only Admins (or service_role) can update order status or assign printers
CREATE POLICY "Only admins can update orders status or assign printer" 
ON public.orders FOR UPDATE 
TO authenticated 
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- Users can delete their own orders only if in PENDING_ADMIN_APPROVAL or AWAITING_PAYMENT state
CREATE POLICY "Users can cancel pending unpaid orders" 
ON public.orders FOR DELETE 
TO authenticated 
USING (auth.uid() = user_id AND status IN ('PENDING_ADMIN_APPROVAL', 'AWAITING_PAYMENT'));

-- 4. Storage Bucket Setup (stl-uploads)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'stl-uploads',
    'stl-uploads',
    false, -- Private bucket: access only via server-generated short-lived signed URLs
    209715200, -- 200 MB max limit
    ARRAY['application/slate', 'application/vnd.ms-pki.stl', 'model/stl', 'model/x.stl-binary', 'model/x.stl-ascii', 'application/octet-stream']
)
ON CONFLICT (id) DO UPDATE SET 
    public = false,
    file_size_limit = 209715200;

-- Storage RLS Policies
CREATE POLICY "Users can upload their own stl files" 
ON storage.objects FOR INSERT 
TO authenticated 
WITH CHECK (
    bucket_id = 'stl-uploads' AND 
    (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can read their own stl files" 
ON storage.objects FOR SELECT 
TO authenticated 
USING (
    bucket_id = 'stl-uploads' AND 
    ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
);

CREATE POLICY "Admins or Service Role can delete stl files" 
ON storage.objects FOR DELETE 
TO authenticated 
USING (
    bucket_id = 'stl-uploads' AND public.is_admin()
);
