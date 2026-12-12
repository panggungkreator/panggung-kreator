import { describe, it, expect } from "vitest";
import {
  calculateQrisFee,
  computeCheckoutPricing,
  parsePackagePrice,
} from "../pricing";

describe("checkout pricing & QRIS 0.7% fee", () => {
  it("parses package price string and number safely", () => {
    expect(parsePackagePrice("Rp 49.000")).toBe(49000);
    expect(parsePackagePrice("100000")).toBe(100000);
    expect(parsePackagePrice(75000)).toBe(75000);
    expect(parsePackagePrice(null, 49000)).toBe(49000);
  });

  it("calculates 0.7% QRIS fee rounded up to integer rupiah", () => {
    expect(calculateQrisFee(100000)).toBe(700);
    expect(calculateQrisFee(49000)).toBe(Math.ceil(49000 * 0.007)); // 343
    expect(calculateQrisFee(0)).toBe(0);
  });

  it("computes pricing breakdown without voucher", () => {
    const res = computeCheckoutPricing({ basePrice: 100000 });
    expect(res).toEqual({
      basePrice: 100000,
      discountAmount: 0,
      subtotal: 100000,
      paymentFee: 700,
      finalAmount: 100700,
      feeRate: 0.007,
    });
  });

  it("applies percentage voucher before adding 0.7% QRIS fee", () => {
    const res = computeCheckoutPricing({
      basePrice: 100000,
      discountType: "percentage",
      discountValue: 50,
    });
    expect(res).toEqual({
      basePrice: 100000,
      discountAmount: 50000,
      subtotal: 50000,
      paymentFee: 350,
      finalAmount: 50350,
      feeRate: 0.007,
    });
  });

  it("sets paymentFee to 0 when voucher makes subtotal 0 (100% free)", () => {
    const res = computeCheckoutPricing({
      basePrice: 100000,
      discountType: "percentage",
      discountValue: 100,
    });
    expect(res.subtotal).toBe(0);
    expect(res.paymentFee).toBe(0);
    expect(res.finalAmount).toBe(0);
  });
});
