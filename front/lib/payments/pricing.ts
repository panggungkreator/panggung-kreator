import "server-only";

export const QRIS_FEE_FLAT = 1000; // Rp 1.000 flat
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

export function calculateQrisFee(subtotal: number): number {
  const cleanSubtotal = Math.max(0, Math.round(subtotal));
  if (cleanSubtotal <= 0) return 0;
  return QRIS_FEE_FLAT;
}

export function computeCheckoutPricing({
  basePrice,
  discountType,
  discountValue,
  includeQrisFee = true,
}: {
  basePrice: number;
  discountType?: "nominal" | "percentage" | string | null;
  discountValue?: number | null;
  includeQrisFee?: boolean;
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
  const paymentFee = includeQrisFee ? calculateQrisFee(subtotal) : 0;
  const finalAmount = subtotal + paymentFee;

  return {
    basePrice: cleanBase,
    discountAmount,
    subtotal,
    paymentFee,
    finalAmount,
    feeRate: includeQrisFee ? QRIS_FEE_RATE : 0,
  };
}
