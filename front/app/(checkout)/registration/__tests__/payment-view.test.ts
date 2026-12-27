import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PaymentStep } from "../PaymentStep";
import type { ActiveOrderState } from "../checkout-state";

const BASE_ORDER: ActiveOrderState = {
  orderId: "PK-AKAD-9001",
  status: "pending",
  basePrice: 49000,
  discountAmount: 0,
  paymentFee: 343,
  finalAmount: 49343,
  uniqueCode: 0,
  paymentMethod: "QRIS (Mayar)",
  qrString: "00020101021226580014ID.CO.QRIS.WWW",
  link: "https://mayar.id/pay/9001",
  expiredAt: "2026-12-27T12:00:00.000Z",
  packageName: "Membership Reguler",
  createdAtMs: 1_700_000_000_000,
};

function renderPayment(
  order: ActiveOrderState,
  overrides: {
    invoiceError?: string | null;
    remainingMs?: number;
    isRetryingInvoice?: boolean;
    isCheckingStatus?: boolean;
    statusNote?: string;
  } = {}
) {
  return renderToStaticMarkup(
    createElement(PaymentStep, {
      order,
      remainingMs: overrides.remainingMs ?? 30 * 60 * 1000,
      invoiceError: overrides.invoiceError ?? null,
      isRetryingInvoice: overrides.isRetryingInvoice ?? false,
      isCheckingStatus: overrides.isCheckingStatus ?? false,
      statusNote: overrides.statusNote ?? "",
      onRetryInvoice: () => {},
      onCheckStatus: () => {},
      onRestart: () => {},
    })
  );
}

describe("RG-05 tampilan QRIS, invoice retry, cabang manual, dan kedaluwarsa", () => {
  it("merender QR + tautan resmi dengan aria-label lengkap, QR saja tanpa tautan tebakan, dan tautan saja", () => {
    const bothHtml = renderPayment(BASE_ORDER);
    expect(bothHtml).toContain("<svg");
    expect(bothHtml).toContain("PK-AKAD-9001");
    expect(bothHtml).toContain('href="https://mayar.id/pay/9001"');
    expect(bothHtml).toContain("30:00");

    const qrOnlyHtml = renderPayment({ ...BASE_ORDER, link: null });
    expect(qrOnlyHtml).toContain("<svg");
    expect(qrOnlyHtml).not.toContain("Buka halaman pembayaran");

    const linkOnlyHtml = renderPayment({ ...BASE_ORDER, qrString: null });
    expect(linkOnlyHtml).toContain('href="https://mayar.id/pay/9001"');
    expect(linkOnlyHtml).toContain("Bayar di halaman Mayar");
  });

  it("menampilkan tombol Coba lagi invoice saat Mayar gagal dan pesan aman tanpa memaksa Mayar pada mode manual", () => {
    const errHtml = renderPayment(
      { ...BASE_ORDER, qrString: null, link: null },
      { invoiceError: "Sistem pembayaran sedang sibuk." }
    );
    expect(errHtml).toContain("Sistem pembayaran sedang sibuk.");
    expect(errHtml).toContain("Coba lagi buat QRIS");

    const manualHtml = renderPayment({
      ...BASE_ORDER,
      paymentMethod: "Transfer Bank",
      paymentFee: 0,
      uniqueCode: 321,
      finalAmount: 49321,
      qrString: null,
      link: null,
    });
    expect(manualHtml).toContain("Transfer Bank");
    expect(manualHtml).toContain("PK-AKAD-9001");
    expect(manualHtml).toContain("Cek status pembayaran");
    expect(manualHtml).not.toContain("Coba lagi buat QRIS");
  });

  it("menampilkan status kedaluwarsa dengan tombol Daftar ulang", () => {
    const expiredHtml = renderPayment({ ...BASE_ORDER, status: "expired" }, { remainingMs: 0 });
    expect(expiredHtml).toContain("Waktu pembayaran berakhir");
    expect(expiredHtml).toContain("Daftar ulang");
  });
});
