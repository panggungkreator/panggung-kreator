import { describe, expect, it } from "vitest";
import { calculateReferralCommission } from "../referral-commission";

describe("calculateReferralCommission", () => {
  const settings = { mode: "percentage", percentage: "20", flatAmount: "10000" } as const;
  const amounts = { gross: 99000, discount: 0, final: 100000, fee: 1000 };

  it("calculates Rp19,800 from the package subtotal after excluding the QRIS fee", () => {
    expect(calculateReferralCommission(settings, amounts)).toBe(19800);
    expect(calculateReferralCommission(settings, { ...amounts, gross: 0 })).toBe(19800);
  });

  it("deducts vouchers from the package price, including vouchers covering the entire price", () => {
    expect(calculateReferralCommission(settings, { ...amounts, discount: 10000 })).toBe(17800);
    expect(calculateReferralCommission(settings, { ...amounts, discount: 99000, final: 0, fee: 0 })).toBe(0);
  });

  it("uses the positive per-code reward first and accepts a zero global percentage", () => {
    expect(calculateReferralCommission(settings, amounts, 12500)).toBe(12500);
    expect(calculateReferralCommission({ ...settings, percentage: "0" }, amounts)).toBe(0);
    expect(calculateReferralCommission({ ...settings, mode: "flat" }, amounts)).toBe(10000);
  });
});
