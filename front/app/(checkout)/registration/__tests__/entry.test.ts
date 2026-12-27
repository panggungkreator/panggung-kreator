import { describe, expect, it, vi } from "vitest";
import {
  formatRupiah,
  resolveRegistrationEntry,
  resolveScreen,
  type ActiveOrderState,
  type CheckoutPackage,
  type PricingState,
} from "../checkout-state";

const PKG_DEFAULT: CheckoutPackage = {
  id: "pkg-default",
  name: "Membership Reguler",
  price: 49000,
  is_default: true,
  benefits: [{ text: "Akses sesi mingguan", isIncluded: true }],
};

const PKG_CUSTOM: CheckoutPackage = {
  id: "pkg-custom",
  name: "Membership Intensif",
  price: 120000,
  is_default: false,
  benefits: [{ text: "Mentoring intensif", isIncluded: true }],
};

const PRICING_OK: PricingState = {
  basePrice: 120000,
  discountAmount: 0,
  subtotal: 120000,
  paymentFee: 840,
  finalAmount: 120840,
  feeRate: 0.007,
  provider: "mayar",
  packageName: "Membership Intensif",
};

const PRICING_FREE: PricingState = {
  basePrice: 0,
  discountAmount: 0,
  subtotal: 0,
  paymentFee: 0,
  finalAmount: 0,
  feeRate: 0,
  provider: "mayar",
  packageName: "Membership Gratis",
};

const PENDING_ORDER: ActiveOrderState = {
  orderId: "PK-AKAD-1001",
  status: "pending",
  basePrice: 49000,
  discountAmount: 0,
  paymentFee: 343,
  finalAmount: 49343,
  uniqueCode: 0,
  paymentMethod: "QRIS (Mayar)",
  qrString: "000201010212",
  link: "https://mayar.id/pay/1001",
  expiredAt: "2026-12-27T12:00:00.000Z",
  packageName: "Membership Reguler",
  createdAtMs: 1_700_000_000_000,
};

describe("RG-01 gerbang akses, pemilihan paket, harga server, dan resolusi layar", () => {
  it("mengembalikan not_found ketika toggle checkout mati tanpa memanggil paket atau harga", async () => {
    const getCheckoutEnabled = vi.fn(async () => false);
    const getPackage = vi.fn();
    const getPackages = vi.fn();
    const getPricing = vi.fn();

    const result = await resolveRegistrationEntry(
      { packageId: "pkg-custom" },
      { getCheckoutEnabled, getPackage, getPackages, getPricing }
    );

    expect(result).toEqual({ kind: "not_found" });
    expect(getPackage).not.toHaveBeenCalled();
    expect(getPackages).not.toHaveBeenCalled();
    expect(getPricing).not.toHaveBeenCalled();
  });

  it("memilih packageId valid, fallback ke is_default lalu elemen pertama, dan redirect / bila daftar kosong", async () => {
    const callOrder: string[] = [];

    const validRes = await resolveRegistrationEntry(
      { packageId: "pkg-custom" },
      {
        getCheckoutEnabled: async () => {
          callOrder.push("enabled");
          return true;
        },
        getPackage: async (id) => {
          callOrder.push(`pkg:${id}`);
          return { success: true, data: PKG_CUSTOM };
        },
        getPackages: async () => {
          callOrder.push("packages");
          return { success: true, data: [PKG_DEFAULT] };
        },
        getPricing: async (id) => {
          callOrder.push(`pricing:${id}`);
          return { success: true, data: PRICING_OK };
        },
      }
    );

    expect(callOrder).toEqual(["enabled", "pkg:pkg-custom", "pricing:pkg-custom"]);
    expect(validRes.kind).toBe("ready");
    if (validRes.kind === "ready") {
      expect(validRes.selectedPackage.id).toBe("pkg-custom");
      expect(validRes.initialQuote).toEqual({ kind: "ready", pricing: PRICING_OK });
    }

    // packageId tidak valid -> fallback getPackages -> is_default
    const invalidPkgRes = await resolveRegistrationEntry(
      { packageId: "tidak-ada" },
      {
        getCheckoutEnabled: async () => true,
        getPackage: async () => ({ success: false, data: null }),
        getPackages: async () => ({
          success: true,
          data: [{ ...PKG_CUSTOM, is_default: false }, PKG_DEFAULT],
        }),
        getPricing: async () => ({ success: true, data: PRICING_OK }),
      }
    );
    expect(invalidPkgRes.kind).toBe("ready");
    if (invalidPkgRes.kind === "ready") {
      expect(invalidPkgRes.selectedPackage.id).toBe("pkg-default");
    }

    // Tanpa is_default -> elemen pertama
    const firstFallback = await resolveRegistrationEntry(
      {},
      {
        getCheckoutEnabled: async () => true,
        getPackage: async () => ({ success: false, data: null }),
        getPackages: async () => ({
          success: true,
          data: [{ ...PKG_CUSTOM, is_default: false }],
        }),
        getPricing: async () => ({ success: true, data: PRICING_OK }),
      }
    );
    expect(firstFallback.kind).toBe("ready");
    if (firstFallback.kind === "ready") {
      expect(firstFallback.selectedPackage.id).toBe("pkg-custom");
    }

    // Daftar kosong -> redirect /
    const emptyRes = await resolveRegistrationEntry(
      {},
      {
        getCheckoutEnabled: async () => true,
        getPackage: async () => ({ success: false, data: null }),
        getPackages: async () => ({ success: true, data: [] }),
        getPricing: async () => ({ success: true, data: PRICING_OK }),
      }
    );
    expect(emptyRes).toEqual({ kind: "redirect_home" });
  });

  it("menjaga harga 0 sah dan tidak mencetak nominal buatan ketika getCheckoutPricingAction gagal", async () => {
    const freeRes = await resolveRegistrationEntry(
      { packageId: "pkg-free" },
      {
        getCheckoutEnabled: async () => true,
        getPackage: async () => ({
          success: true,
          data: { id: "pkg-free", name: "Gratis", price: 0 },
        }),
        getPackages: async () => ({ success: true, data: [] }),
        getPricing: async () => ({ success: true, data: PRICING_FREE }),
      }
    );

    expect(freeRes.kind).toBe("ready");
    if (freeRes.kind === "ready") {
      expect(freeRes.initialQuote).toEqual({ kind: "ready", pricing: PRICING_FREE });
      if (freeRes.initialQuote.kind === "ready") {
        expect(freeRes.initialQuote.pricing.finalAmount).toBe(0);
      }
    }

    const failedPricingRes = await resolveRegistrationEntry(
      { packageId: "pkg-custom" },
      {
        getCheckoutEnabled: async () => true,
        getPackage: async () => ({ success: true, data: PKG_CUSTOM }),
        getPackages: async () => ({ success: true, data: [] }),
        getPricing: async () => ({ success: false, error: "Server timeout" }),
      }
    );

    expect(failedPricingRes.kind).toBe("ready");
    if (failedPricingRes.kind === "ready") {
      expect(failedPricingRes.initialQuote.kind).toBe("error");
      expect(JSON.stringify(failedPricingRes.initialQuote)).not.toContain("49000");
      expect(JSON.stringify(failedPricingRes.initialQuote)).not.toContain("1000");
    }
  });

  it("resolveScreen mendahulukan restoring, lalu status pesanan aktif, baru formulir pendaftaran", () => {
    expect(resolveScreen(true, null)).toBe("restoring");
    expect(resolveScreen(true, PENDING_ORDER)).toBe("restoring");
    expect(resolveScreen(false, PENDING_ORDER)).toBe("pending");
    expect(resolveScreen(false, { ...PENDING_ORDER, status: "expired" })).toBe(
      "expired"
    );
    expect(resolveScreen(false, { ...PENDING_ORDER, status: "paid" })).toBe("paid");
    expect(resolveScreen(false, null)).toBe("registration");
    expect(formatRupiah(0)).toContain("0");
  });
});
