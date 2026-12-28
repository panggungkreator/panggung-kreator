import "server-only";

import {
  calculateDynamicFee,
  DEFAULT_PAYMENT_FEE_SETTINGS,
  type GlobalPaymentFeeSettings,
  type ItemFeeOverride,
} from "./fee-config";

export const QRIS_FEE_FLAT = 1000; // Fallback default Rp 1.000 flat
export const QRIS_FEE_RATE = 0;

export interface PricingBreakdown {
  basePrice: number;
  discountAmount: number;
  subtotal: number;
  paymentFee: number;
  finalAmount: number;
  feeRate: number;
}

export function parsePackagePrice(rawPrice: unknown, fallback = 49000): number {
  if (typeof rawPrice === "number" && Number.isFinite(rawPrice) && rawPrice >= 0) {
    return Math.round(rawPrice);
  }
  if (typeof rawPrice === "string") {
    const parsed = Number.parseInt(rawPrice.replace(/\D/g, ""), 10);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      return parsed;
    }
  }
  return fallback;
}

export function calculateQrisFee(
  subtotal: number,
  globalSettings: GlobalPaymentFeeSettings = DEFAULT_PAYMENT_FEE_SETTINGS,
  itemOverride?: ItemFeeOverride | null,
): number {
  return calculateDynamicFee(subtotal, globalSettings, itemOverride).feeAmount;
}

export function computeCheckoutPricing({
  basePrice,
  discountType,
  discountValue,
  includeQrisFee = true,
  feeSettings = DEFAULT_PAYMENT_FEE_SETTINGS,
  itemFeeOverride = null,
}: {
  basePrice: number;
  discountType?: "nominal" | "percentage" | string | null;
  discountValue?: number | null;
  includeQrisFee?: boolean;
  feeSettings?: GlobalPaymentFeeSettings;
  itemFeeOverride?: ItemFeeOverride | null;
}): PricingBreakdown {
  const cleanBase = Math.max(0, Math.round(basePrice));
  let discountAmount = 0;

  if (discountType === "nominal" && typeof discountValue === "number" && discountValue > 0) {
    discountAmount = Math.min(cleanBase, Math.round(discountValue));
  } else if (
    discountType === "percentage" &&
    typeof discountValue === "number" &&
    discountValue > 0
  ) {
    discountAmount = Math.min(cleanBase, Math.round((cleanBase * discountValue) / 100));
  }

  const subtotal = Math.max(0, cleanBase - discountAmount);
  const isFullyDiscountedByVoucher = cleanBase > 0 && discountAmount >= cleanBase;
  const feeResult = includeQrisFee
    ? calculateDynamicFee(subtotal, feeSettings, itemFeeOverride, {
        allowCustomFlatOnZero: !isFullyDiscountedByVoucher,
      })
    : { feeAmount: 0, feeRate: 0 };
  const paymentFee = feeResult.feeAmount;
  const finalAmount = subtotal + paymentFee;

  return {
    basePrice: cleanBase,
    discountAmount,
    subtotal,
    paymentFee,
    finalAmount,
    feeRate: includeQrisFee ? feeResult.feeRate : 0,
  };
}
