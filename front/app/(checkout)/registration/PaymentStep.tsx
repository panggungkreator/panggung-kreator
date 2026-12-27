"use client";

import React from "react";
import { AlertTriangle, Clock, ExternalLink, RefreshCw } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import {
  formatCountdown,
  formatRupiah,
  type ActiveOrderState,
} from "./checkout-state";
import styles from "./checkout.module.css";

interface PaymentStepProps {
  order: ActiveOrderState;
  remainingMs: number;
  invoiceError: string | null;
  isRetryingInvoice: boolean;
  isCheckingStatus: boolean;
  statusNote: string;
  headingRef?: React.RefObject<HTMLHeadingElement | null>;
  onRetryInvoice: () => void;
  onCheckStatus: () => void;
  onRestart: () => void;
}

function isSafePaymentLink(raw?: string | null): raw is string {
  if (!raw || typeof raw !== "string") return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function PaymentStep({
  order,
  remainingMs,
  invoiceError,
  isRetryingInvoice,
  isCheckingStatus,
  statusNote,
  headingRef,
  onRetryInvoice,
  onCheckStatus,
  onRestart,
}: PaymentStepProps) {
  const isManualMode =
    order.paymentMethod?.toLowerCase().includes("transfer") ||
    (typeof order.uniqueCode === "number" && order.uniqueCode > 0);
  const safeLink = isSafePaymentLink(order.link) ? order.link.trim() : null;
  const formattedTotal = formatRupiah(order.finalAmount);

  if (order.status === "expired") {
    return (
      <section className={styles.panel} aria-labelledby="payment-step-heading">
        <div>
          <span className={`${styles.statusBadge} ${styles.statusExpired}`}>
            Kedaluwarsa
          </span>
          <h2
            id="payment-step-heading"
            ref={headingRef}
            tabIndex={-1}
            className={styles.sectionHeading}
            style={{ marginTop: 12 }}
          >
            Waktu pembayaran berakhir
          </h2>
          <p className={styles.sectionDesc}>
            Pesanan {order.orderId} sudah melewati batas waktu pembayaran. Data pendaftaran yang
            belum dibayar telah dibersihkan agar kamu bisa mendaftar ulang.
          </p>
        </div>

        <div className={styles.actionsRow}>
          <button type="button" onClick={onRestart} className={styles.btnGold}>
            <RefreshCw size={16} aria-hidden="true" />
            <span>Daftar ulang</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.panel} aria-labelledby="payment-step-heading">
      <div>
        <span className={styles.statusBadge}>Menunggu pembayaran</span>
        <h2
          id="payment-step-heading"
          ref={headingRef}
          tabIndex={-1}
          className={styles.sectionHeading}
          style={{ marginTop: 12 }}
        >
          Selesaikan pembayaran
        </h2>
        <p className={styles.sectionDesc}>
          Pesanan <strong>{order.orderId}</strong> untuk <strong>{order.packageName}</strong>{" "}
          sebesar <strong>{formattedTotal}</strong>. Status tetap menunggu sampai dikonfirmasi
          server.
        </p>
      </div>

      {order.expiredAt && (
        <div className={styles.countdownBar}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
            <Clock size={16} aria-hidden="true" />
            <span>Sisa waktu pembayaran</span>
          </span>
          <span className={styles.countdownTime}>{formatCountdown(remainingMs)}</span>
        </div>
      )}

      {statusNote && (
        <div className={styles.alertInfo} role="status">
          <span>{statusNote}</span>
        </div>
      )}

      {isManualMode ? (
        <div className={styles.alertInfo}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <strong>Mode pembayaran: {order.paymentMethod || "Transfer Bank"}</strong>
            <p style={{ margin: 0 }}>
              Instruksi transfer manual belum ditampilkan di halaman ini. Catat nomor pesanan{" "}
              <strong>{order.orderId}</strong> dengan nominal <strong>{formattedTotal}</strong>{" "}
              lalu periksa status setelah konfirmasi tim.
            </p>
          </div>
        </div>
      ) : invoiceError && !order.qrString && !safeLink ? (
        <div className={styles.alertError} role="alert">
          <AlertTriangle size={18} aria-hidden="true" style={{ flex: "none", marginTop: 2 }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 12, width: "100%" }}>
            <div>
              <strong>QRIS belum terbentuk</strong>
              <p style={{ margin: "4px 0 0" }}>{invoiceError}</p>
            </div>
            <div>
              <button
                type="button"
                onClick={onRetryInvoice}
                disabled={isRetryingInvoice}
                className={styles.btnGold}
              >
                <RefreshCw size={16} aria-hidden="true" />
                <span>{isRetryingInvoice ? "Membuat ulang QRIS..." : "Coba lagi buat QRIS"}</span>
              </button>
            </div>
          </div>
        </div>
      ) : order.qrString ? (
        <div className={styles.qrBox}>
          <div className={styles.qrSurface}>
            <QRCodeSVG
              value={order.qrString}
              size={220}
              level="M"
              bgColor="#FFFFFF"
              fgColor="#000000"
              aria-label={`Kode QRIS pembayaran pesanan ${order.orderId} sebesar ${formattedTotal}`}
            />
          </div>

          <p className={styles.fieldHint}>
            Pindai QRIS dengan aplikasi e-wallet atau mobile banking yang mendukung QRIS.
          </p>

          {safeLink && (
            <a
              href={safeLink}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.btnOutline}
            >
              <span>Buka halaman pembayaran</span>
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          )}
        </div>
      ) : safeLink ? (
        <div className={styles.qrBox}>
          <p className={styles.sectionDesc} style={{ margin: 0 }}>
            Lanjutkan pembayaran QRIS melalui halaman pembayaran resmi Mayar.
          </p>
          <a
            href={safeLink}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.btnGold}
          >
            <span>Bayar di halaman Mayar</span>
            <ExternalLink size={16} aria-hidden="true" />
          </a>
        </div>
      ) : (
        <div className={styles.alertInfo}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, width: "100%" }}>
            <span>
              Tautan atau QRIS untuk pesanan <strong>{order.orderId}</strong> belum tersedia.
            </span>
            <div>
              <button
                type="button"
                onClick={onRetryInvoice}
                disabled={isRetryingInvoice}
                className={styles.btnOutline}
              >
                <RefreshCw size={15} aria-hidden="true" />
                <span>{isRetryingInvoice ? "Memuat ulang..." : "Coba lagi buat QRIS"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <div className={styles.actionsRow}>
        <button
          type="button"
          onClick={onCheckStatus}
          disabled={isCheckingStatus}
          className={styles.btnOutline}
        >
          <RefreshCw size={15} aria-hidden="true" />
          <span>{isCheckingStatus ? "Memeriksa status..." : "Cek status pembayaran"}</span>
        </button>
      </div>
    </section>
  );
}
