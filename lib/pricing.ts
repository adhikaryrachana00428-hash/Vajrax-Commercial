import { CustomerType, DeliveryType, QualityPreset, PricingSettings } from './supabase/types';
import { createAdminClient } from './supabase/admin';

export const DEFAULT_PRICING_SETTINGS: PricingSettings = {
  id: 1,
  college_normal_rate: 4.0,
  college_precision_rate: 6.0,
  external_normal_rate: 6.0,
  external_precision_rate: 8.0,
  min_order_fee: 30.0,
};

export const COLLEGE_EMAIL_DOMAIN = '@svyasa-sas.edu.in';

export interface UserPricingCalculation {
  customerType: CustomerType;
  ratePerGram: number;
  qualityPreset: QualityPreset;
  rawCalculatedCost: number;
  minOrderFee: number;
  isMinimumFeeApplied: boolean;
  calculatedPrintCost: number;
  allowedDelivery: DeliveryType[];
  isCollegeAccount: boolean;
}

/**
 * Determines customer classification (COLLEGE vs EXTERNAL), applicable print rate, 
 * allowed delivery methods, and calculates transparent print cost breakdown.
 */
export function getPricingForUser(
  email: string | undefined | null,
  qualityPreset: QualityPreset,
  weightGrams: number,
  settings: PricingSettings = DEFAULT_PRICING_SETTINGS
): UserPricingCalculation {
  const safeEmail = (email || '').toLowerCase().trim();
  const isCollege = safeEmail.endsWith(COLLEGE_EMAIL_DOMAIN);

  const customerType: CustomerType = isCollege ? 'COLLEGE' : 'EXTERNAL';
  const minOrderFee = settings.min_order_fee ?? 30.0;

  let ratePerGram: number;

  if (isCollege) {
    ratePerGram = qualityPreset === 'PRECISION'
      ? (settings.college_precision_rate ?? 6.0)
      : (settings.college_normal_rate ?? 4.0);
  } else {
    ratePerGram = qualityPreset === 'PRECISION'
      ? (settings.external_precision_rate ?? 8.0)
      : (settings.external_normal_rate ?? 6.0);
  }

  // 1. raw_calculated_cost = calculated_weight_grams * per_gram_rate
  const rawCost = Math.round(weightGrams * ratePerGram * 100) / 100;
  // 2. is_minimum_fee_applied = raw_calculated_cost < minimum_fee
  const isMinimumFeeApplied = rawCost < minOrderFee;
  // 3. final_print_cost = Math.max(raw_calculated_cost, minimum_fee)
  const calculatedPrintCost = Math.max(minOrderFee, rawCost);

  const allowedDelivery: DeliveryType[] = isCollege
    ? ['LAB_PICKUP']
    : ['LAB_PICKUP', 'PAN_INDIA_SHIPPING'];

  return {
    customerType,
    ratePerGram,
    qualityPreset,
    rawCalculatedCost: rawCost,
    minOrderFee,
    isMinimumFeeApplied,
    calculatedPrintCost,
    allowedDelivery,
    isCollegeAccount: isCollege,
  };
}

/**
 * Fetches live pricing settings from Supabase database with default fallback.
 */
export async function getLivePricingSettings(): Promise<PricingSettings> {
  try {
    const adminSupabase = createAdminClient();
    const { data, error } = await adminSupabase
      .from('pricing_settings')
      .select('*')
      .eq('id', 1)
      .single();

    if (error || !data) {
      return DEFAULT_PRICING_SETTINGS;
    }

    return {
      id: data.id,
      college_normal_rate: parseFloat(data.college_normal_rate),
      college_precision_rate: parseFloat(data.college_precision_rate),
      external_normal_rate: parseFloat(data.external_normal_rate),
      external_precision_rate: parseFloat(data.external_precision_rate),
      min_order_fee: parseFloat(data.min_order_fee),
      updated_at: data.updated_at,
    };
  } catch {
    return DEFAULT_PRICING_SETTINGS;
  }
}
