import { DeliveryType } from './supabase/types';

/**
 * Calculates shipping cost in INR (₹) based on delivery option and calculated weight in grams.
 * 
 * Rules:
 * - LAB_PICKUP: ₹0
 * - PAN_INDIA_SHIPPING:
 *   - Weight <= 250g: ₹60
 *   - Weight 251g - 1000g: ₹110
 *   - Weight > 1000g: ₹110 + ₹40 for every additional 500g (or fraction thereof)
 */
export function calculateShippingCost(
  deliveryType: DeliveryType,
  weightGrams: number
): number {
  if (deliveryType === 'LAB_PICKUP') {
    return 0;
  }

  const weight = Math.max(0, weightGrams);

  if (weight <= 250) {
    return 60;
  }

  if (weight <= 1000) {
    return 110;
  }

  const excessWeightGrams = weight - 1000;
  const additional500gUnits = Math.ceil(excessWeightGrams / 500);

  return 110 + additional500gUnits * 40;
}
