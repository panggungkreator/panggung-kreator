"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import {
  createMayarInvoiceAction,
  getCheckoutOrderStateAction,
  getCheckoutPricingAction,
  registerMemberAction,
} from "@/lib/actions/checkout-actions";
import { validateReferralCodeAction } from "@/lib/actions/referral-actions";
import { Modal } from "@/components/ui/Modal";
import {
  formatRupiah,
  resolveScreen,
  type CheckoutPackage,
  type QuoteState,
} from "./checkout-state";
import {
  EMPTY_IDENTITY,
  EMPTY_IDENTITY_ERRORS,
  getFirstIdentityErrorField,
  hasIdentityErrors,
  toCheckoutPayload,
  validateIdentity,
  type IdentityFieldErrors,
  type IdentityFormValues,
} from "./checkout-form";
import { OrderSummary } from "./OrderSummary";
import { IdentityStep } from "./IdentityStep";
import {
  createLatestRequestGuard,
  createSingleSubmitGuard,
  extractReferralCodeInput,
  mapRegistrationResultToOrder,
  PackageStep,
} from "./PackageStep";
import { PaymentStep } from "./PaymentStep";
import { CompletionStep } from "./CompletionStep";
import { useCheckoutOrder } from "./useCheckoutOrder";
import styles from "./checkout.module.css";

interface CheckoutClientProps {
  selectedPackage: CheckoutPackage;
  initialQuote: QuoteState;
  initialReferralParam?: string | null;
}

export default function CheckoutClient({
  selectedPackage,
  initialQuote,
  initialReferralParam = null,
}: CheckoutClientProps) {
  const router = useRouter();
  const [quote, setQuote] = useState<QuoteState>(initialQuote);
  const [isBenefitsModalOpen, setIsBenefitsModalOpen] = useState(false);

  // Identity state
  const [formData, setFormData] = useState<IdentityFormValues>(EMPTY_IDENTITY);
  const [formErrors, setFormErrors] = useState<IdentityFieldErrors>(EMPTY_IDENTITY_ERRORS);

  // Voucher state
  const [voucherInput, setVoucherInput] = useState("");
  const [isValidatingVoucher, setIsValidatingVoucher] = useState(false);
  const [appliedVoucher, setAppliedVoucher] = useState<{
    code: string;
    discountNominal: number;
  } | null>(null);
  const [voucherMessage, setVoucherMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  // Referral state
  const [referralInput, setReferralInput] = useState(initialReferralParam ?? "");
  const [isValidatingReferral, setIsValidatingReferral] = useState(Boolean(initialReferralParam));
  const [appliedReferral, setAppliedReferral] = useState<{
    code: string;
    ownerName: string;
  } | null>(null);
  const [referralMessage, setReferralMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [isReferralFromUrl, setIsReferralFromUrl] = useState(Boolean(initialReferralParam));

  // Submission & invoice retry state (strictly separated)
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [invoiceError, setInvoiceError] = useState<string | null>(null);
  const [isRetryingInvoice, setIsRetryingInvoice] = useState(false);

  // Concurrency guards
  const voucherGuardRef = useRef(createLatestRequestGuard());
  const referralGuardRef = useRef(createLatestRequestGuard());
  const submitGuardRef = useRef(createSingleSubmitGuard());

  const paymentHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const completionHeadingRef = useRef<HTMLHeadingElement | null>(null);

  const {
    restoring,
    restoreError,
    activeOrder,
    setActiveOrder,
    remainingMs,
    liveStatusMessage,
    statusNote,
    isCheckingStatus,
    autoRedirectWa,
    runRestore,
    checkStatusNow,
    setNewOrder,
    clearOrderAndRestart,
  } = useCheckoutOrder();

  const screen = resolveScreen(restoring, activeOrder);

  // Validate referral from URL parameter on mount
  useEffect(() => {
    if (!initialReferralParam) return;
    const token = referralGuardRef.current.next();

    void (async () => {
      try {
        const res = await validateReferralCodeAction(initialReferralParam);
        if (!referralGuardRef.current.isLatest(token)) return;
        if (res.success && res.code) {
          setAppliedReferral({ code: res.code, ownerName: res.ownerName || "" });
          setReferralMessage({ type: "success", text: "Kode referral terpasang." });
        } else {
          setAppliedReferral(null);
          setIsReferralFromUrl(false);
          setReferralMessage({
            type: "error",
            text: res.error || "Kode referral dari tautan tidak valid.",
          });
        }
      } catch {
        if (!referralGuardRef.current.isLatest(token)) return;
        setAppliedReferral(null);
        setIsReferralFromUrl(false);
        setReferralMessage({
          type: "error",
          text: "Gagal memeriksa kode referral dari tautan.",
        });
      } finally {
        if (referralGuardRef.current.isLatest(token)) {
          setIsValidatingReferral(false);
        }
      }
    })();
  }, [initialReferralParam]);

  const handleFieldChange = (field: keyof IdentityFormValues, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (field === "fullName" || field === "whatsapp" || field === "email") {
      setFormErrors((prev) => (prev[field] ? { ...prev, [field]: "" } : prev));
    }
  };

  const refreshQuote = useCallback(
    async (voucherCode?: string) => {
      const token = voucherGuardRef.current.next();
      setQuote({ kind: "loading" });
      try {
        const res = await getCheckoutPricingAction(selectedPackage.id, voucherCode);
        if (!voucherGuardRef.current.isLatest(token)) return;
        if (res.success && res.data) {
          setQuote({ kind: "ready", pricing: res.data });
        } else {
          setQuote({
            kind: "error",
            message: res.error || "Harga belum dapat dimuat.",
          });
        }
      } catch {
        if (!voucherGuardRef.current.isLatest(token)) return;
        setQuote({ kind: "error", message: "Gagal memuat harga dari server." });
      }
    },
    [selectedPackage.id]
  );

  const handleApplyVoucher = async () => {
    const cleanCode = voucherInput.trim().toUpperCase();
    if (!cleanCode) return;

    const token = voucherGuardRef.current.next();
    setIsValidatingVoucher(true);
    setVoucherMessage(null);

    try {
      const res = await getCheckoutPricingAction(selectedPackage.id, cleanCode);
      if (!voucherGuardRef.current.isLatest(token)) return;
      if (res.success && res.data) {
        setQuote({ kind: "ready", pricing: res.data });
        setAppliedVoucher({
          code: res.data.voucherCode || cleanCode,
          discountNominal: res.data.discountAmount,
        });
        setVoucherMessage({
          type: "success",
          text: `Voucher diterapkan. Potongan ${formatRupiah(res.data.discountAmount)}.`,
        });
      } else {
        setAppliedVoucher(null);
        setVoucherMessage({
          type: "error",
          text: res.error || "Kode voucher tidak valid.",
        });
      }
    } catch {
      if (!voucherGuardRef.current.isLatest(token)) return;
      setVoucherMessage({ type: "error", text: "Gagal memeriksa kode voucher." });
    } finally {
      if (voucherGuardRef.current.isLatest(token)) {
        setIsValidatingVoucher(false);
      }
    }
  };

  const handleRemoveVoucher = async () => {
    const token = voucherGuardRef.current.next();
    setIsValidatingVoucher(true);
    setVoucherInput("");
    setAppliedVoucher(null);
    setVoucherMessage(null);

    try {
      const res = await getCheckoutPricingAction(selectedPackage.id);
      if (!voucherGuardRef.current.isLatest(token)) return;
      if (res.success && res.data) {
        setQuote({ kind: "ready", pricing: res.data });
      } else {
        setQuote({
          kind: "error",
          message: res.error || "Harga belum dapat dimuat ulang setelah menghapus voucher.",
        });
      }
    } catch {
      if (!voucherGuardRef.current.isLatest(token)) return;
      setQuote({ kind: "error", message: "Gagal memuat ulang harga paket." });
    } finally {
      if (voucherGuardRef.current.isLatest(token)) {
        setIsValidatingVoucher(false);
      }
    }
  };

  const handleApplyReferral = async () => {
    const cleanCode = extractReferralCodeInput(referralInput);
    if (!cleanCode) return;
    setReferralInput(cleanCode);

    const token = referralGuardRef.current.next();
    setIsValidatingReferral(true);
    setReferralMessage(null);

    try {
      const res = await validateReferralCodeAction(cleanCode);
      if (!referralGuardRef.current.isLatest(token)) return;
      if (res.success && res.code) {
        setAppliedReferral({ code: res.code, ownerName: res.ownerName || "" });
        setReferralMessage({ type: "success", text: "Kode referral terpasang." });
      } else {
        setAppliedReferral(null);
        setReferralMessage({
          type: "error",
          text: res.error || "Kode referral tidak valid.",
        });
      }
    } catch {
      if (!referralGuardRef.current.isLatest(token)) return;
      setAppliedReferral(null);
      setReferralMessage({ type: "error", text: "Gagal memeriksa kode referral." });
    } finally {
      if (referralGuardRef.current.isLatest(token)) {
        setIsValidatingReferral(false);
      }
    }
  };

  const handleRemoveReferral = () => {
    referralGuardRef.current.next();
    setAppliedReferral(null);
    setReferralInput("");
    setReferralMessage(null);
    setIsReferralFromUrl(false);
  };

  const handleSubmitRegistration = async (
    focusFirstError: (field: keyof IdentityFieldErrors) => void
  ) => {
    const nextErrors = validateIdentity(formData);
    setFormErrors(nextErrors);
    if (hasIdentityErrors(nextErrors)) {
      const firstError = getFirstIdentityErrorField(nextErrors);
      if (firstError) focusFirstError(firstError);
      return;
    }

    if (quote.kind !== "ready" || isValidatingVoucher || isValidatingReferral) {
      return;
    }

    if (!submitGuardRef.current.tryAcquire()) return;
    setIsSubmitting(true);
    setSubmitError("");
    setInvoiceError(null);

    try {
      const payload = toCheckoutPayload(formData, {
        packageId: selectedPackage.id,
        usedVoucherCode: appliedVoucher?.code,
        referralCode: appliedReferral?.code,
      });

      const res = await registerMemberAction(payload);
      if (res.success && res.orderId) {
        let mappedOrder = mapRegistrationResultToOrder(res, selectedPackage, quote.pricing);

        if (!mappedOrder) {
          const recovered = await getCheckoutOrderStateAction(res.orderId);
          if (recovered.success && recovered.data) {
            mappedOrder = {
              orderId: recovered.data.orderId,
              status: recovered.data.status,
              basePrice: recovered.data.basePrice,
              discountAmount: recovered.data.discountAmount,
              paymentFee: recovered.data.paymentFee,
              finalAmount: recovered.data.finalAmount,
              uniqueCode: recovered.data.uniqueCode,
              paymentMethod: recovered.data.paymentMethod,
              qrString: recovered.data.qrString,
              link: recovered.data.link,
              expiredAt: recovered.data.expiredAt,
              packageName: recovered.data.packageName,
              createdAtMs: Date.now(),
            };
          }
        }

        if (mappedOrder) {
          setNewOrder(mappedOrder);
          if (res.invoiceError) {
            setInvoiceError(res.invoiceError);
          }
          window.requestAnimationFrame(() => {
            if (mappedOrder!.status === "paid") {
              completionHeadingRef.current?.focus();
            } else {
              paymentHeadingRef.current?.focus();
            }
          });
        } else {
          setSubmitError(
            `Pendaftaran tercatat dengan nomor ${res.orderId}, namun rincian pesanan belum termuat. Muat ulang halaman untuk memulihkan pesanan.`
          );
        }
      } else {
        setSubmitError(res.error || "Gagal memproses pendaftaran. Silakan coba lagi.");
      }
    } catch {
      setSubmitError(
        "Koneksi terganggu saat mengirim pendaftaran. Periksa koneksi atau muat ulang sebelum mencoba lagi agar tidak terjadi pendaftaran ganda."
      );
    } finally {
      submitGuardRef.current.release();
      setIsSubmitting(false);
    }
  };

  const handleRetryInvoice = async () => {
    if (!activeOrder || isRetryingInvoice) return;
    const targetOrderId = activeOrder.orderId;
    setIsRetryingInvoice(true);
    setInvoiceError(null);

    try {
      const res = await createMayarInvoiceAction(targetOrderId);
      if (res.success && res.data) {
        setActiveOrder((prev) => {
          if (!prev || prev.orderId !== targetOrderId || prev.status === "paid") return prev;
          return {
            ...prev,
            status: "pending",
            qrString: res.data!.qrString,
            link: res.data!.link,
            expiredAt: res.data!.expiredAt,
            finalAmount: res.data!.amount,
            paymentFee: res.data!.paymentFee,
            createdAtMs: Date.now(),
          };
        });
      } else {
        setInvoiceError(res.error || "Gagal membuat QRIS pembayaran. Silakan coba lagi.");
      }
    } catch {
      setInvoiceError("Gagal menghubungi server pembayaran. Silakan coba lagi.");
    } finally {
      setIsRetryingInvoice(false);
    }
  };

  const handleRestartAfterExpiry = () => {
    clearOrderAndRestart();
    setInvoiceError(null);
    setSubmitError("");
  };

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <header className={styles.topBar}>
          <div className={styles.topLeft}>
            {screen === "registration" && (
              <button
                type="button"
                onClick={() => router.back()}
                className={styles.backBtn}
                aria-label="Kembali ke halaman sebelumnya"
              >
                <ArrowLeft size={18} aria-hidden="true" />
                <span className={styles.mobileHeaderText}>Kembali</span>
              </button>
            )}
            <div>
              <h1 className={styles.h1}>
                <span className={styles.desktopTitle}>Pendaftaran Panggung Kreator Membership</span>
                <span className={styles.mobileHeaderText}>Daftar Membership</span>
              </h1>
              <p className={styles.subtitle}>
                {screen === "paid"
                  ? "Pembayaran terkonfirmasi."
                  : screen === "pending"
                    ? "Selesaikan pembayaran sesuai rincian resmi pesanan."
                    : "Isi data diri, lalu lanjut ke pembayaran."}
              </p>
            </div>
          </div>
        </header>

        {/* Live region khusus perubahan status penting (bukan countdown per detik) */}
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {liveStatusMessage}
        </div>

        {screen === "restoring" ? (
          <div className={styles.singleCol}>
            <div className={styles.panel} role="status" aria-busy="true">
              <h2 className={styles.sectionHeading}>Memeriksa sesi pesanan</h2>
              <p className={styles.sectionDesc}>
                Sedang memeriksa apakah ada pesanan pendaftaran sebelumnya yang belum selesai...
              </p>
            </div>
          </div>
        ) : restoreError && !activeOrder ? (
          <div className={styles.singleCol}>
            <div className={styles.panel} role="alert">
              <div className={styles.alertError}>
                <AlertTriangle size={18} aria-hidden="true" style={{ flex: "none", marginTop: 2 }} />
                <div>
                  <strong>Pesanan {restoreError.orderId} belum dapat dipulihkan</strong>
                  <p style={{ margin: "4px 0 0" }}>{restoreError.message}</p>
                </div>
              </div>
              <div className={styles.actionsRow}>
                <button type="button" onClick={runRestore} className={styles.btnGold}>
                  <RotateCcw size={16} aria-hidden="true" />
                  <span>Cek ulang pesanan</span>
                </button>
                <button
                  type="button"
                  onClick={clearOrderAndRestart}
                  className={styles.btnOutline}
                >
                  <span>Mulai pendaftaran baru</span>
                </button>
              </div>
            </div>
          </div>
        ) : screen === "paid" && activeOrder ? (
          <div className={styles.singleCol}>
            <CompletionStep
              order={activeOrder}
              headingRef={completionHeadingRef}
              autoRedirectWa={autoRedirectWa}
            />
          </div>
        ) : screen === "registration" ? (
          <div className={styles.grid}>
            <IdentityStep
              values={formData}
              errors={formErrors}
              onChange={handleFieldChange}
              onSubmit={handleSubmitRegistration}
            />
            <PackageStep
              selectedPackage={selectedPackage}
              quote={quote}
              voucherInput={voucherInput}
              appliedVoucher={appliedVoucher}
              voucherMessage={voucherMessage}
              isValidatingVoucher={isValidatingVoucher}
              referralInput={referralInput}
              appliedReferral={appliedReferral}
              referralMessage={referralMessage}
              isValidatingReferral={isValidatingReferral}
              isReferralFromUrl={isReferralFromUrl}
              isSubmitting={isSubmitting}
              submitError={submitError}
              onVoucherInputChange={setVoucherInput}
              onApplyVoucher={handleApplyVoucher}
              onRemoveVoucher={handleRemoveVoucher}
              onReferralInputChange={setReferralInput}
              onApplyReferral={handleApplyReferral}
              onRemoveReferral={handleRemoveReferral}
              onOpenBenefits={() => setIsBenefitsModalOpen(true)}
              onRetryQuote={() => refreshQuote(appliedVoucher?.code)}
            />
          </div>
        ) : activeOrder && (
          <div className={styles.grid}>
            <PaymentStep
              order={activeOrder}
              remainingMs={remainingMs}
              invoiceError={invoiceError}
              isRetryingInvoice={isRetryingInvoice}
              isCheckingStatus={isCheckingStatus}
              statusNote={statusNote}
              headingRef={paymentHeadingRef}
              onRetryInvoice={handleRetryInvoice}
              onCheckStatus={checkStatusNow}
              onRestart={handleRestartAfterExpiry}
            />
            <div className={styles.summaryCol}>
              <OrderSummary
                selectedPackage={selectedPackage}
                quote={quote}
                activeOrder={activeOrder}
              />
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={isBenefitsModalOpen}
        onClose={() => setIsBenefitsModalOpen(false)}
        title="Fasilitas paket"
        subtitle={selectedPackage.name || "Membership Panggung Kreator"}
      >
        <ul className={styles.benefitsList}>
          {selectedPackage.benefits && selectedPackage.benefits.length > 0 ? (
            selectedPackage.benefits.map((benefit, idx) => {
              const included = benefit.isIncluded !== false;
              return (
                <li
                  key={idx}
                  className={`${styles.benefitItem} ${included ? "" : styles.benefitExcluded}`}
                >
                  {included ? (
                    <CheckCircle2
                      size={18}
                      aria-hidden="true"
                      style={{ flex: "none", marginTop: 2, color: "#15803d" }}
                    />
                  ) : (
                    <XCircle
                      size={18}
                      aria-hidden="true"
                      style={{ flex: "none", marginTop: 2, color: "var(--pk-ink-muted)" }}
                    />
                  )}
                  <span>{benefit.text}</span>
                </li>
              );
            })
          ) : (
            <li className={styles.benefitItem}>
              <CheckCircle2
                size={18}
                aria-hidden="true"
                style={{ flex: "none", marginTop: 2, color: "#15803d" }}
              />
              <span>Akses penuh keanggotaan Panggung Kreator.</span>
            </li>
          )}
        </ul>
      </Modal>
    </div>
  );
}
