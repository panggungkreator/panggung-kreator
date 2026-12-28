import { describe, expect, it } from "vitest";
import {
  calculateDynamicFee,
  formatFeeSummary,
  normalizeItemFeeOverride,
  resolveEffectiveFeeConfig,
  type GlobalPaymentFeeSettings,
} from "../fee-config";
import { computeCheckoutPricing } from "../pricing";

describe("dynamic payment fee configuration", () => {
  const globalFlat: GlobalPaymentFeeSettings = {
    mode: "flat",
    flatAmount: "1000",
    percentage: "0.7",
  };

  const globalPercent: GlobalPaymentFeeSettings = {
    mode: "percentage",
    flatAmount: "1000",
    percentage: "2.5",
  };

  it("uses global flat or percentage when item mode is global or omitted", () => {
    expect(calculateDynamicFee(100000, globalFlat).feeAmount).toBe(1000);
    expect(calculateDynamicFee(100000, globalFlat, { fee_mode: "global" }).feeAmount).toBe(1000);

    const pctRes = calculateDynamicFee(100000, globalPercent);
    expect(pctRes.feeAmount).toBe(2500);
    expect(pctRes.feeRate).toBeCloseTo(0.025);
    expect(formatFeeSummary(pctRes.config)).toBe("2,5%");
  });

  it("prioritizes custom flat or custom percentage override over global", () => {
    const customFlat = calculateDynamicFee(100000, globalPercent, {
      fee_mode: "custom",
      fee_type: "flat",
      fee_value: 2000,
    });
    expect(customFlat.feeAmount).toBe(2000);
    expect(customFlat.config.source).toBe("custom");
    expect(formatFeeSummary(customFlat.config)).toBe("Rp 2.000");

    const customPct = calculateDynamicFee(50000, globalFlat, {
      fee_mode: "custom",
      fee_type: "percentage",
      fee_value: 1.5,
    });
    expect(customPct.feeAmount).toBe(750);
    expect(customPct.config.source).toBe("custom");
  });

  it("returns 0 fee for free transactions (subtotal <= 0) or 0 fee value", () => {
    expect(calculateDynamicFee(0, globalFlat).feeAmount).toBe(0);
    expect(
      calculateDynamicFee(100000, globalFlat, {
        fee_mode: "custom",
        fee_type: "flat",
        fee_value: 0,
      }).feeAmount,
    ).toBe(0);
  });

  it("normalizes item fee overrides cleanly", () => {
    expect(
      normalizeItemFeeOverride({
        fee_mode: "global",
        fee_type: "flat",
        fee_value: 5000,
      }),
    ).toEqual({
      fee_mode: "global",
      fee_type: null,
      fee_value: null,
    });

    expect(
      normalizeItemFeeOverride({
        fee_mode: "custom",
        fee_type: "percentage",
        fee_value: "150",
      }),
    ).toEqual({
      fee_mode: "custom",
      fee_type: "percentage",
      fee_value: 100,
    });

    expect(resolveEffectiveFeeConfig(globalFlat, null)).toEqual({
      source: "global",
      type: "flat",
      value: 1000,
    });
  });

  it("computes checkout pricing with dynamic global + custom item fee override", () => {
    const breakdown = computeCheckoutPricing({
      basePrice: 100000,
      discountType: "nominal",
      discountValue: 20000,
      includeQrisFee: true,
      feeSettings: globalFlat,
      itemFeeOverride: {
        fee_mode: "custom",
        fee_type: "percentage",
        fee_value: 5,
      },
    });

    expect(breakdown.subtotal).toBe(80000);
    expect(breakdown.paymentFee).toBe(4000);
    expect(breakdown.finalAmount).toBe(84000);
  });

  it("charges custom flat admin fee when package base price is 0, while keeping 100% voucher free", () => {
    const freePkgWithCustomFee = computeCheckoutPricing({
      basePrice: 0,
      includeQrisFee: true,
      feeSettings: globalFlat,
      itemFeeOverride: {
        fee_mode: "custom",
        fee_type: "flat",
        fee_value: 500,
      },
    });
    expect(freePkgWithCustomFee.subtotal).toBe(0);
    expect(freePkgWithCustomFee.paymentFee).toBe(500);
    expect(freePkgWithCustomFee.finalAmount).toBe(500);

    const voucherFullDiscount = computeCheckoutPricing({
      basePrice: 100000,
      discountType: "percentage",
      discountValue: 100,
      includeQrisFee: true,
      feeSettings: globalFlat,
      itemFeeOverride: {
        fee_mode: "custom",
        fee_type: "flat",
        fee_value: 500,
      },
    });
    expect(voucherFullDiscount.subtotal).toBe(0);
    expect(voucherFullDiscount.paymentFee).toBe(0);
    expect(voucherFullDiscount.finalAmount).toBe(0);
  });
});
