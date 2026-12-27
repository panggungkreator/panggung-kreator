import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { OrderSummary } from "../OrderSummary";
import type { ActiveOrderState, CheckoutPackage, QuoteState } from "../checkout-state";

const LONG_PKG: CheckoutPackage = {
  id: "pkg-long",
  name: "Membership Tahunan Komunitas Panggung Kreator Bandung Lengkap Sekali",
  benefits: [
    { text: "Akses seluruh sesi latihan mingguan", isIncluded: true },
    { text: "Tidak termasuk sesi privat", isIncluded: false },
  ],
};

const READY_QUOTE: QuoteState = {
  kind: "ready",
  pricing: {
    basePrice: 100000,
    discountAmount: 0,
    subtotal: 100000,
    paymentFee: 0,
    finalAmount: 100000,
    feeRate: 0,
    provider: "mayar",
    packageName: LONG_PKG.name,
  },
};

const ACTIVE_ORDER: ActiveOrderState = {
  orderId: "PK-AKAD-5555",
  status: "pending",
  basePrice: 49000,
  discountAmount: 10000,
  paymentFee: 273,
  finalAmount: 39273,
  uniqueCode: 0,
  paymentMethod: "QRIS (Mayar)",
  qrString: "000201",
  link: "https://mayar.id/pay/5555",
  expiredAt: "2026-12-27T12:00:00.000Z",
  packageName: "Paket Order Tersimpan",
  createdAtMs: 1_700_000_000_000,
};

describe("RG-02 ringkasan pesanan", () => {
  it("menangani harga belum tersedia, diskon 0, biaya 0, nama paket panjang, dan tanpa NaN", () => {
    const errHtml = renderToStaticMarkup(
      createElement(OrderSummary, {
        selectedPackage: LONG_PKG,
        quote: { kind: "error", message: "Harga belum dapat dimuat" },
        activeOrder: null,
      })
    );
    expect(errHtml).toContain("Harga belum dapat dimuat");
    expect(errHtml).not.toContain("49.000");
    expect(errHtml).not.toContain("NaN");

    const zeroExtraHtml = renderToStaticMarkup(
      createElement(OrderSummary, {
        selectedPackage: LONG_PKG,
        quote: READY_QUOTE,
        activeOrder: null,
      })
    );
    expect(zeroExtraHtml).toContain(LONG_PKG.name!);
    expect(zeroExtraHtml).toContain("100.000");
    expect(zeroExtraHtml).not.toContain("NaN");
  });

  it("mengutamakan nominal dan nama paket dari pesanan aktif dibanding penawaran URL", () => {
    const html = renderToStaticMarkup(
      createElement(OrderSummary, {
        selectedPackage: LONG_PKG,
        quote: READY_QUOTE,
        activeOrder: ACTIVE_ORDER,
      })
    );
    expect(html).toContain("Paket Order Tersimpan");
    expect(html).toContain("39.273");
    expect(html).toContain("49.000");
    expect(html).toContain("10.000");
    expect(html).toContain("273");
    expect(html).not.toContain("100.000");
    expect(html).not.toContain("NaN");

    // Mode manual dengan kode unik
    const manualHtml = renderToStaticMarkup(
      createElement(OrderSummary, {
        selectedPackage: LONG_PKG,
        quote: READY_QUOTE,
        activeOrder: {
          ...ACTIVE_ORDER,
          paymentMethod: "Transfer Bank",
          paymentFee: 0,
          uniqueCode: 345,
          finalAmount: 39345,
        },
      })
    );
    expect(manualHtml).toContain("Kode unik");
    expect(manualHtml).toContain("345");
    expect(manualHtml).toContain("39.345");
  });
});
