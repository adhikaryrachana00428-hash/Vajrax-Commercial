-- Migration: Add Dynamic Dual Pricing (College vs External) and Customer Type

-- 1. Create customer_type_enum
DO $$ BEGIN
    CREATE TYPE customer_type_enum AS ENUM ('COLLEGE', 'EXTERNAL');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. Add customer_type to orders table
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS customer_type customer_type_enum NOT NULL DEFAULT 'EXTERNAL';

-- 3. Create pricing_settings table (Single Row Table)
CREATE TABLE IF NOT EXISTS public.pricing_settings (
    id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    college_normal_rate NUMERIC NOT NULL DEFAULT 4.0,
    college_precision_rate NUMERIC NOT NULL DEFAULT 6.0,
    external_normal_rate NUMERIC NOT NULL DEFAULT 6.0,
    external_precision_rate NUMERIC NOT NULL DEFAULT 8.0,
    min_order_fee NUMERIC NOT NULL DEFAULT 30.0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed initial default settings if empty
INSERT INTO public.pricing_settings (id, college_normal_rate, college_precision_rate, external_normal_rate, external_precision_rate, min_order_fee)
VALUES (1, 4.0, 6.0, 6.0, 8.0, 30.0)
ON CONFLICT (id) DO NOTHING;

-- 4. Enable RLS on pricing_settings
ALTER TABLE public.pricing_settings ENABLE ROW LEVEL SECURITY;

-- Allow public read access to pricing_settings
CREATE POLICY "Pricing settings are readable by everyone"
ON public.pricing_settings FOR SELECT
TO public
USING (true);

-- Only Admins can update pricing_settings
CREATE POLICY "Pricing settings are updateable by admins only"
ON public.pricing_settings FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());
