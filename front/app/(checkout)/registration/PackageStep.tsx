"use client";

import React, { useState } from "react";
import { AlertTriangle, Plus } from "lucide-react";
import {
  type ActiveOrderState,
  type CheckoutPackage,
  type PricingState,
  type QuoteState,
} from "./checkout-state";
import { OrderSummary } from "./OrderSummary";
import styles from "./checkout.module.css";

export function createLatestRequestGuard() {
  let latestId = 0;
  return {
    next() {
      latestId += 1;
      return latestId;
    },
    isLatest(token: number) {
      return token === latestId;
    },
  };
}

export function createSingleSubmitGuard() {
  let locked = false;
  return {
    tryAcquire() {
      if (locked) return false;
      locked = true;
      return true;
    },
    release() {
      locked = false;
    },
    isLocked() {
      return locked;
    },
  };
}

export function extractReferralCodeInput(raw: string): string {
  const text = raw.trim();
  if (!text) return "";
  if (/[?&](ref|referral)=/i.test(text)) {
    try {
      const parsed = new URL(text.startsWith("http") ? text : `https://${text}`);
      const param = parsed.searchParams.get("ref") || parsed.searchParams.get("referral");
      if (param) return param.trim().toUpperCase();
    } catch {
      const match = text.match(/[?&](?:ref|referral)=([^&#\s]+)/i);
      if (match?.[1]) return match[1].trim().toUpperCase();
    }
  }
  return text.toUpperCase();
}

export interface RegisterActionResponseShape {
  success: boolean;
  orderId?: string;
  basePrice?: number;
  discountAmount?: number;
  paymentFee?: number;
  finalPrice?: number;
  uniqueCode?: number;
  paymentProvider?: "mayar" | "manual";
  expiredAt?: string;
  invoice?: {
    qrString: string | null;
    link: string;
    expiredAt: string;
    amount: number;
    paymentFee: number;
  };
  invoiceError?: string;
  whatsappGroupUrl?: string | null;
  error?: string;
}

export function mapRegistrationResultToOrder(
  result: RegisterActionResponseShape,
  selectedPackage: CheckoutPackage,
  fallbackPricing?: PricingState | null
): ActiveOrderState | null {
  if (!result.success || !result.orderId) return null;

  const finalAmount =
    typeof result.finalPrice === "number"
      ? result.finalPrice
      : typeof fallbackPricing?.finalAmount === "number"
        ? fallbackPricing.finalAmount
        : null;

  if (finalAmount === null) return null;

  const isFree = finalAmount === 0;
  const paymentMethod = isFree
    ? "Gratis (Voucher 100%)"
    : result.paymentProvider === "manual"
      ? "Transfer Bank"
      : "QRIS (Mayar)";

  return {
    orderId: result.orderId,
    status: isFree ? "paid" : "pending",
    basePrice:
      typeof result.basePrice === "number"
        ? result.basePrice
        : (fallbackPricing?.basePrice ?? finalAmount),
    discountAmount:
      typeof result.discountAmount === "number"
        ? result.discountAmount
        : (fallbackPricing?.discountAmount ?? 0),
    paymentFee:
      typeof result.paymentFee === "number"
        ? result.paymentFee
        : (fallbackPricing?.paymentFee ?? 0),
    finalAmount,
    uniqueCode: typeof result.uniqueCode === "number" ? result.uniqueCode : 0,
    paymentMethod,
    qrString: isFree ? null : (result.invoice?.qrString ?? null),
    link: isFree ? null : (result.invoice?.link ?? null),
    expiredAt: isFree
      ? null
      : (result.invoice?.expiredAt ?? result.expiredAt ?? null),
    packageName:
      selectedPackage.name || fallbackPricing?.packageName || "Paket Membership",
    createdAtMs: Date.now(),
    whatsappGroupUrl: isFree ? (result.whatsappGroupUrl ?? null) : null,
  };
}

export interface PackageStepProps {
  selectedPackage: CheckoutPackage;
  quote: QuoteState;
  voucherInput: string;
  appliedVoucher: { code: string; discountNominal: number } | null;
  voucherMessage: { type: "error" | "success"; text: string } | null;
  isValidatingVoucher: boolean;
  referralInput: string;
  appliedReferral: { code: string; ownerName: string } | null;
  referralMessage: { type: "error" | "success"; text: string } | null;
  isValidatingReferral: boolean;
  isReferralFromUrl: boolean;
  isSubmitting: boolean;
  submitError: string;
  onVoucherInputChange: (val: string) => void;
  onApplyVoucher: () => void;
  onRemoveVoucher: () => void;
  onReferralInputChange: (val: string) => void;
  onApplyReferral: () => void;
  onRemoveReferral: () => void;
  onOpenBenefits: () => void;
  onRetryQuote: () => void;
}

export function PackageStep({
  selectedPackage,
  quote,
  voucherInput,
  appliedVoucher,
  voucherMessage,
  isValidatingVoucher,
  referralInput,
  appliedReferral,
  referralMessage,
  isValidatingReferral,
  isReferralFromUrl,
  isSubmitting,
  submitError,
  onVoucherInputChange,
  onApplyVoucher,
  onRemoveVoucher,
  onReferralInputChange,
  onApplyReferral,
  onRemoveReferral,
  onOpenBenefits,
  onRetryQuote,
}: PackageStepProps) {
  const [voucherOpen, setVoucherOpen] = useState(Boolean(appliedVoucher || voucherInput));
  const [referralOpen, setReferralOpen] = useState(
    Boolean(isReferralFromUrl || appliedReferral || referralInput)
  );

  const canSubmit =
    quote.kind === "ready" &&
    !isSubmitting &&
    !isValidatingVoucher &&
    !isValidatingReferral;

  const submitLabel = isSubmitting
    ? "Memproses pendaftaran..."
    : quote.kind === "ready" && quote.pricing.finalAmount === 0
      ? "Selesaikan pendaftaran gratis"
      : quote.kind === "ready" && quote.pricing.provider === "manual"
        ? "Lanjut ke instruksi pembayaran"
        : "Daftar & bayar dengan QRIS";

  return (
    <OrderSummary
      selectedPackage={selectedPackage}
      quote={quote}
      activeOrder={null}
      appliedVoucherCode={appliedVoucher?.code}
      onRetryQuote={onRetryQuote}
      onOpenBenefits={onOpenBenefits}
    >
      <div className={styles.discountFields}>
        <div className={styles.disclosureBox}>
          {voucherOpen ? (
            <div id="checkout-voucher-panel">
              {appliedVoucher ? (
                <div className={styles.appliedChip}>
                  <span className={styles.appliedCode}>
                    {appliedVoucher.code} terpasang
                  </span>
                  <button
                    type="button"
                    onClick={onRemoveVoucher}
                    disabled={isValidatingVoucher}
                    className={styles.textBtn}
                  >
                    Hapus voucher
                  </button>
                </div>
              ) : (
                <div className={styles.disclosureRow}>
                  <div className={styles.field}>
                    <label htmlFor="checkout-voucher-input" className={styles.label}>
                      Masukkan kode voucher
                    </label>
                    <input
                      id="checkout-voucher-input"
                      type="text"
                      value={voucherInput}
                      onChange={(e) => onVoucherInputChange(e.target.value.toUpperCase())}
                      placeholder="Contoh: HEMAT20"
                      autoComplete="off"
                      aria-describedby={voucherMessage ? "checkout-voucher-msg" : undefined}
                      className={styles.input}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={onApplyVoucher}
                    disabled={isValidatingVoucher || !voucherInput.trim()}
                    className={styles.btnOutline}
                  >
                    {isValidatingVoucher ? "Memeriksa..." : "Terapkan"}
                  </button>
                </div>
              )}

              {voucherMessage && (
                <p
                  id="checkout-voucher-msg"
                  className={
                    voucherMessage.type === "error" ? styles.fieldError : styles.fieldSuccess
                  }
                  role={voucherMessage.type === "error" ? "alert" : "status"}
                  style={{ marginTop: 8 }}
                >
                  {voucherMessage.text}
                </p>
              )}
            </div>
          ) : (
            <button
              type="button"
              className={styles.disclosureTrigger}
              onClick={(event) => {
                setVoucherOpen(true);
                if (event.detail === 0) {
                  requestAnimationFrame(() => document.getElementById("checkout-voucher-input")?.focus());
                }
              }}
            >
              <Plus size={16} aria-hidden="true" />
              Punya kode voucher?
            </button>
          )}
        </div>

        {/* Referral Disclosure */}
        <div className={styles.disclosureBox}>
          {referralOpen ? (
            <div id="checkout-referral-panel">
              {isValidatingReferral ? (
                <p className={styles.fieldHint} role="status">
                  Memeriksa kode referral...
                </p>
              ) : appliedReferral ? (
                <div className={styles.appliedChip}>
                  <span className={styles.appliedCode}>
                    {appliedReferral.code}
                    {appliedReferral.ownerName ? ` · ${appliedReferral.ownerName}` : ""} (Terpasang)
                  </span>
                  {!isReferralFromUrl && (
                    <button type="button" onClick={onRemoveReferral} className={styles.textBtn}>
                      Hapus
                    </button>
                  )}
                </div>
              ) : (
                <div className={styles.disclosureRow}>
                  <div className={styles.field}>
                    <label htmlFor="checkout-referral-input" className={styles.label}>
                      Kode atau tautan referral
                    </label>
                    <input
                      id="checkout-referral-input"
                      type="text"
                      value={referralInput}
                      disabled={isReferralFromUrl && Boolean(appliedReferral)}
                      onChange={(e) =>
                        onReferralInputChange(extractReferralCodeInput(e.target.value))
                      }
                      placeholder="Contoh: RIZAL2026"
                      autoComplete="off"
                      aria-describedby={referralMessage ? "checkout-referral-msg" : undefined}
                      className={styles.input}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={onApplyReferral}
                    disabled={isValidatingReferral || !referralInput.trim()}
                    className={styles.btnOutline}
                  >
                    Gunakan
                  </button>
                </div>
              )}

              {referralMessage && (
                <p
                  id="checkout-referral-msg"
                  className={
                    referralMessage.type === "error" ? styles.fieldError : styles.fieldSuccess
                  }
                  role={referralMessage.type === "error" ? "alert" : "status"}
                  style={{ marginTop: 8 }}
                >
                  {referralMessage.text}
                </p>
              )}
            </div>
          ) : (
            <button
              type="button"
              className={styles.disclosureTrigger}
              onClick={(event) => {
                setReferralOpen(true);
                if (event.detail === 0) {
                  requestAnimationFrame(() => document.getElementById("checkout-referral-input")?.focus());
                }
              }}
            >
              <Plus size={16} aria-hidden="true" />
              Punya kode referral?
            </button>
          )}
        </div>
      </div>

      {submitError && (
        <div className={styles.alertError} role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      <button
        type="submit"
        form="checkout-form"
        disabled={!canSubmit}
        className={`${styles.btnPrimary} ${styles.payButton}`}
      >
        {submitLabel}
      </button>
      {quote.kind === "ready" && (
        <p className={styles.paymentNote}>
          {quote.pricing.finalAmount === 0
            ? "Kredensial masuk dikirim ke email setelah pendaftaran selesai."
            : quote.pricing.provider === "mayar"
              ? "Pembayaran QRIS diproses lewat Mayar. Kredensial masuk dikirim ke email setelah pembayaran berhasil."
              : "Instruksi pembayaran tersedia setelah mendaftar. Kredensial masuk dikirim ke email setelah pembayaran terkonfirmasi."}
        </p>
      )}
    </OrderSummary>
  );
}
