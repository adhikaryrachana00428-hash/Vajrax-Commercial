export type QualityPreset = 'NORMAL' | 'PRECISION';
export type InfillPreset = 'DECATIORIVE_15' | 'DECORATIVE_15' | 'STANDARD_25' | 'HEAVY_70';
export type PrintColor = 'WHITE' | 'BLACK';
export type DeliveryType = 'LAB_PICKUP' | 'PAN_INDIA_SHIPPING';
export type CustomerType = 'COLLEGE' | 'EXTERNAL';
export type OrderStatus =
  | 'PENDING_ADMIN_APPROVAL'
  | 'AWAITING_PAYMENT'
  | 'QUEUED'
  | 'PRINTING'
  | 'COMPLETED'
  | 'DELIVERED'
  | 'CANCELLED';

export interface BoundingBox {
  x: number; // width mm
  y: number; // depth mm
  z: number; // height mm
}

export interface ShippingAddress {
  fullName: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
}

export interface UserProfile {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  whatsapp_number: string;
  address_line?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  updated_at?: string;
}

export interface Printer {
  id: number;
  name: string;
  is_active: boolean;
  current_order_id: string | null;
}

export interface Order {
  id: string;
  user_id: string;
  stl_file_path: string;
  stl_file_name: string;
  file_size_mb: number;
  bounding_box: BoundingBox;
  calculated_weight_grams: number;
  model_weight?: number;
  support_weight?: number;
  estimated_print_time_seconds: number;
  quality_preset: QualityPreset;
  infill_preset: InfillPreset;
  color: PrintColor;
  customer_type: CustomerType;
  customer_name?: string | null;
  print_cost: number;
  shipping_cost: number;
  total_price: number;
  delivery_type: DeliveryType;
  shipping_address: ShippingAddress | null;
  contact_whatsapp: string;
  status: OrderStatus;
  assigned_printer_id: number | null;
  estimated_start_time: string | null;
  created_at: string;
  completed_at?: string | null;
}

export interface PricingSettings {
  id: number;
  college_normal_rate: number;
  college_precision_rate: number;
  external_normal_rate: number;
  external_precision_rate: number;
  min_order_fee: number;
  updated_at?: string;
}
