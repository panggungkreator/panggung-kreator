import React from "react";
import { RotateCcw } from "lucide-react";
import {
  formatRupiah,
  type ActiveOrderState,
  type CheckoutPackage,
  type QuoteState,
} from "./checkout-state";
import styles from "./checkout.module.css";

interface OrderSummaryProps {
  selectedPackage: CheckoutPackage;
  quote: QuoteState;
  activeOrder: ActiveOrderState | null;
  appliedVoucherCode?: string | null;
  onRetryQuote?: () => void;
  onOpenBenefits?: () => void;
  children?: React.ReactNode;
}

export function OrderSummary({
  selectedPackage,
  quote,
  activeOrder,
  appliedVoucherCode,
  onRetryQuote,
  onOpenBenefits,
  children,
}: OrderSummaryProps) {
  if (activeOrder) {
    const isManual =
      activeOrder.paymentMethod?.toLowerCase().includes("transfer") ||
      (typeof activeOrder.uniqueCode === "number" && activeOrder.uniqueCode > 0);
    const subtotal = Math.max(0, activeOrder.basePrice - activeOrder.discountAmount);

    return (
      <aside className={styles.summaryPanel} aria-label="Ringkasan pesanan aktif">
        <div className={styles.summaryHeader}>
          <div>
            <h2 className={styles.summaryTitle}>Ringkasan pesanan</h2>
            <p className={styles.packageName}>{activeOrder.packageName}</p>
          </div>
        </div>

        <ul className={styles.priceList}>
          <li className={styles.priceRow}>
            <span>Harga paket</span>
            <span>{formatRupiah(activeOrder.basePrice)}</span>
          </li>

          {activeOrder.discountAmount > 0 && (
            <li className={`${styles.priceRow} ${styles.priceDiscount}`}>
              <span>Diskon voucher</span>
              <span>- {formatRupiah(activeOrder.discountAmount)}</span>
            </li>
          )}

          {activeOrder.discountAmount > 0 && (
            <li className={styles.priceRow}>
              <span>Subtotal</span>
              <span>{formatRupiah(subtotal)}</span>
            </li>
          )}

          {activeOrder.paymentFee > 0 && (
            <li className={styles.priceRow}>
              <span>Biaya layanan</span>
              <span>+ {formatRupiah(activeOrder.paymentFee)}</span>
            </li>
          )}

          {isManual && typeof activeOrder.uniqueCode === "number" && activeOrder.uniqueCode > 0 && (
            <li className={styles.priceRow}>
              <span>Kode unik</span>
              <span>+ {formatRupiah(activeOrder.uniqueCode)}</span>
            </li>
          )}
        </ul>

        <div className={styles.priceTotal}>
          <span>Total pembayaran</span>
          <span>{formatRupiah(activeOrder.finalAmount)}</span>
        </div>

        <div className={styles.orderMetaLine}>
          <span>No. Pesanan</span>
          <span>{activeOrder.orderId}</span>
        </div>
      </aside>
    );
  }

  const displayPackageName =
    (quote.kind === "ready" ? quote.pricing.packageName : undefined) ||
    selectedPackage.name ||
    "Paket Membership";

  return (
    <aside
      className={`${styles.summaryPanel} ${styles.registrationPayment}`}
      aria-labelledby="registration-payment-heading"
      data-lenis-prevent-wheel
    >
      <h2 id="registration-payment-heading" className={styles.panelHeading}>
        <span aria-hidden="true">2</span>
        {quote.kind === "ready" && quote.pricing.provider === "mayar"
          ? "Pembayaran (QRIS)"
          : "Pembayaran"}
      </h2>

      <div className={styles.packageRow}>
        <div>
          <p className={styles.registrationPackageName}>{displayPackageName}</p>
          {onOpenBenefits && (
            <button type="button" onClick={onOpenBenefits} className={styles.packageDetailsLink}>
              Fasilitas membership
            </button>
          )}
        </div>
        {quote.kind === "ready" && <span>{formatRupiah(quote.pricing.basePrice)}</span>}
      </div>

      {quote.kind === "loading" ? (
        <div className={styles.alertInfo} role="status">
          <span>Memuat rincian harga resmi dari server...</span>
        </div>
      ) : quote.kind === "error" ? (
        <div className={styles.alertError} role="alert">
          <div style={{ display: "flex", flexDirection: "column", gap: 10, width: "100%" }}>
            <span>{quote.message || "Harga belum dapat dimuat."}</span>
            {onRetryQuote && (
              <button type="button" onClick={onRetryQuote} className={styles.btnOutline}>
                <RotateCcw size={15} aria-hidden="true" />
                <span>Coba lagi</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <ul className={styles.priceList}>
            <li className={styles.priceRow}>
              <span>Harga paket</span>
              <span>{formatRupiah(quote.pricing.basePrice)}</span>
            </li>

            {quote.pricing.discountAmount > 0 && (
              <li className={`${styles.priceRow} ${styles.priceDiscount}`}>
                <span>
                  Diskon{appliedVoucherCode ? ` (${appliedVoucherCode})` : ""}
                </span>
                <span>- {formatRupiah(quote.pricing.discountAmount)}</span>
              </li>
            )}

            <li className={styles.priceRow}>
              <span>Biaya layanan</span>
              <span>
                {quote.pricing.paymentFee > 0
                  ? `+ ${formatRupiah(quote.pricing.paymentFee)}`
                  : formatRupiah(0)}
              </span>
            </li>
          </ul>

          <div className={styles.priceTotal}>
            <span>Total pembayaran</span>
            <span aria-live="polite" aria-atomic="true">{formatRupiah(quote.pricing.finalAmount)}</span>
          </div>
        </>
      )}
      {children}
    </aside>
  );
}
