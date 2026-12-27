import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  createLatestRequestGuard,
  createSingleSubmitGuard,
  extractReferralCodeInput,
  mapRegistrationResultToOrder,
  PackageStep,
} from "../PackageStep";
import type { CheckoutPackage, PricingState } from "../checkout-state";

const PKG: CheckoutPackage = {
  id: "pkg-1",
  name: "Membership Reguler",
  benefits: [{ text: "Akses kelas mingguan", isIncluded: true }],
};

const PRICING_BASE: PricingState = {
  basePrice: 100000,
  discountAmount: 0,
  subtotal: 100000,
  paymentFee: 700,
  finalAmount: 100700,
  feeRate: 0.007,
  provider: "mayar",
  packageName: "Membership Reguler",
};

describe("RG-04 potongan voucher/referral, guard balapan request, dan single submit", () => {
  it("mengabaikan respons voucher yang selesai terlambat saat kode baru sudah menggantikannya", async () => {
    const guard = createLatestRequestGuard();
    const applied: string[] = [];

    let resolveSlow!: (v: string) => void;
    let resolveFast!: (v: string) => void;

    const pSlow = new Promise<string>((r) => {
      resolveSlow = r;
    });
    const pFast = new Promise<string>((r) => {
      resolveFast = r;
    });

    const tokenA = guard.next();
    const runA = pSlow.then((val) => {
      if (guard.isLatest(tokenA)) applied.push(val);
    });

    const tokenB = guard.next();
    const runB = pFast.then((val) => {
      if (guard.isLatest(tokenB)) applied.push(val);
    });

    resolveFast("KODE_B");
    await runB;
    resolveSlow("KODE_A_LAMA");
    await runA;

    expect(applied).toEqual(["KODE_B"]);
  });

  it("mengekstrak kode referral dari tautan yang ditempel dan menormalisasi huruf besar", () => {
    expect(extractReferralCodeInput("https://panggungkreator.web.id/registration?ref=aldi2026")).toBe(
      "ALDI2026"
    );
    expect(
      extractReferralCodeInput("panggungkreator.web.id/registration?packageId=1&referral=budi99")
    ).toBe("BUDI99");
    expect(extractReferralCodeInput("  rizal2026  ")).toBe("RIZAL2026");
  });

  it("mencegah submit ganda simultan dengan guard sinkron dan memetakan hasil Rp0 tanpa QR", async () => {
    const submitGuard = createSingleSubmitGuard();
    const registerFn = vi.fn(async () => ({
      success: true,
      orderId: "PK-AKAD-FREE-1",
      basePrice: 100000,
      discountAmount: 100000,
      paymentFee: 0,
      finalPrice: 0,
      paymentProvider: "mayar" as const,
    }));

    const callOnce = async () => {
      if (!submitGuard.tryAcquire()) return null;
      try {
        return await registerFn();
      } finally {
        submitGuard.release();
      }
    };

    const [r1, r2] = await Promise.all([callOnce(), callOnce()]);
    expect(registerFn).toHaveBeenCalledTimes(1);
    expect(r1?.orderId).toBe("PK-AKAD-FREE-1");
    expect(r2).toBeNull();

    const mappedFree = mapRegistrationResultToOrder(r1!, PKG, PRICING_BASE);
    expect(mappedFree?.status).toBe("paid");
    expect(mappedFree?.finalAmount).toBe(0);
    expect(mappedFree?.qrString).toBeNull();
  });

  it("merender panel pembayaran dengan referral URL langsung terbuka, dan tombol submit terjaga", () => {
    const html = renderToStaticMarkup(
      createElement(PackageStep, {
        selectedPackage: PKG,
        quote: { kind: "ready", pricing: PRICING_BASE },
        voucherInput: "",
        appliedVoucher: null,
        voucherMessage: null,
        isValidatingVoucher: false,
        referralInput: "ALDI2026",
        appliedReferral: null,
        referralMessage: null,
        isValidatingReferral: true,
        isReferralFromUrl: true,
        isSubmitting: false,
        submitError: "",
        onVoucherInputChange: () => {},
        onApplyVoucher: () => {},
        onRemoveVoucher: () => {},
        onReferralInputChange: () => {},
        onApplyReferral: () => {},
        onRemoveReferral: () => {},
        onOpenBenefits: () => {},
        onRetryQuote: () => {},
      })
    );

    expect(html).not.toContain("Punya kode referral?");
    expect(html).toContain('id="checkout-referral-panel"');
    expect(html).toContain("Memeriksa kode referral");
    expect(html).not.toContain("Terpasang");
    expect(html).toMatch(/type="submit" form="checkout-form" disabled/);
    expect(html.indexOf("Total pembayaran")).toBeLessThan(html.indexOf("Punya kode voucher?"));
    expect(html.indexOf("Punya kode voucher?")).toBeLessThan(html.indexOf("Memeriksa kode referral"));
    expect(html.indexOf("Memeriksa kode referral")).toBeLessThan(html.indexOf('type="submit"'));
  });
});
