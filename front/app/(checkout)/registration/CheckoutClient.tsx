"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, ExternalLink, RefreshCw, AlertTriangle } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import {
  registerMemberAction,
  getCheckoutPricingAction,
  createMayarInvoiceAction,
  checkPaymentStatusAction,
  getCheckoutOrderStateAction,
} from "@/lib/actions/checkout-actions";
import { validateReferralCodeAction } from "@/lib/actions/referral-actions";
import { Modal } from "@/components/ui/Modal";
import { InputLine } from "@/components/ui/style-line/InputLine";
import { PhoneNumberLine } from "@/components/ui/style-line/PhoneNumberLine";

interface PricingState {
  basePrice: number;
  discountAmount: number;
  subtotal: number;
  paymentFee: number;
  finalAmount: number;
  feeRate: number;
  provider: "mayar" | "manual";
  packageName?: string;
}

interface ActiveOrderState {
  orderId: string;
  status: "pending" | "paid" | "expired";
  basePrice: number;
  discountAmount: number;
  paymentFee: number;
  finalAmount: number;
  qrString: string | null;
  link: string | null;
  expiredAt: string | null;
  packageName: string;
  createdAtMs: number;
}

const ORDER_STORAGE_KEY = "pangkreas_checkout_order_id";

function formatCountdown(msRemaining: number): string {
  if (msRemaining <= 0) return "00:00";
  const totalSeconds = Math.floor(msRemaining / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

interface CheckoutPackage {
  id?: string;
  name?: string;
  price?: string | number | null;
  benefits?: Array<{ text: string; isIncluded?: boolean }>;
}

export default function CheckoutClient({
  selectedPackage,
  initialPricing,
}: {
  selectedPackage: CheckoutPackage;
  initialPricing?: PricingState;
}) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingSession, setLoadingSession] = useState(true);
  const [error, setError] = useState("");
  const [isBenefitsModalOpen, setIsBenefitsModalOpen] = useState(false);
  const [showVoucherInput, setShowVoucherInput] = useState(false);
  const [showReferralInput, setShowReferralInput] = useState(false);

  // Server-calculated pricing state (anti-tamper)
  const fallbackBase = selectedPackage?.price
    ? Number.parseInt(String(selectedPackage.price).replace(/\D/g, ""), 10) || 49000
    : 49000;
  const fallbackFee = Math.ceil(fallbackBase * 0.007);

  const [pricing, setPricing] = useState<PricingState>(
    initialPricing ?? {
      basePrice: fallbackBase,
      discountAmount: 0,
      subtotal: fallbackBase,
      paymentFee: fallbackFee,
      finalAmount: fallbackBase + fallbackFee,
      feeRate: 0.007,
      provider: "mayar",
      packageName: selectedPackage?.name || "Paket Advanced",
    },
  );

  // Active Order / QRIS State
  const [activeOrder, setActiveOrder] = useState<ActiveOrderState | null>(null);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);
  const [isRetryingInvoice, setIsRetryingInvoice] = useState(false);
  const [remainingMs, setRemainingMs] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>("");

  // Voucher State
  const [voucherCodeInput, setVoucherCodeInput] = useState("");
  const [isValidatingVoucher, setIsValidatingVoucher] = useState(false);
  const [appliedVoucher, setAppliedVoucher] = useState<{
    code: string;
    discountNominal: number;
  } | null>(null);
  const [voucherMessage, setVoucherMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  // Referral Code State
  const [referralCodeInput, setReferralCodeInput] = useState("");
  const [isValidatingReferral, setIsValidatingReferral] = useState(false);
  const [appliedReferral, setAppliedReferral] = useState<{
    code: string;
    ownerName: string;
  } | null>(null);
  const [referralMessage, setReferralMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [isReferralFromUrl, setIsReferralFromUrl] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    fullName: "",
    stageName: "",
    instagram: "",
    tiktok: "",
    whatsapp: "",
    email: "",
    profession: "",
  });

  const [errors, setErrors] = useState({
    fullName: "",
    whatsapp: "",
    email: "",
  });

  // Restore order from server using ONLY orderId stored in localStorage
  useEffect(() => {
    const restoreOrder = async () => {
      try {
        if (typeof window === "undefined") return;

        // Clean up legacy localStorage key if present
        localStorage.removeItem("pangkreas_checkout_state");

        // Auto-detect referral code from URL parameter (?ref=... or ?referral=...)
        const urlParams = new URLSearchParams(window.location.search);
        const refParam = urlParams.get("ref") || urlParams.get("referral");
        if (refParam) {
          const cleanRef = refParam.trim().toUpperCase();
          setReferralCodeInput(cleanRef);
          setShowReferralInput(true);
          setIsReferralFromUrl(true);

          validateReferralCodeAction(cleanRef).then((res) => {
            if (res.success) {
              setAppliedReferral({ code: res.code!, ownerName: res.ownerName! });
              setReferralMessage({ type: "success", text: "Kode referral terpasang" });
            } else {
              setReferralMessage({
                type: "error",
                text: res.error || "Kode referral dari link tidak valid.",
              });
            }
          });
        }

        const savedOrderId = localStorage.getItem(ORDER_STORAGE_KEY);
        if (!savedOrderId) {
          setLoadingSession(false);
          return;
        }

        const res = await getCheckoutOrderStateAction(savedOrderId);
        if (res.success && res.data) {
          if (res.data.status === "paid") {
            localStorage.removeItem(ORDER_STORAGE_KEY);
          }
          setActiveOrder({
            orderId: res.data.orderId,
            status: res.data.status,
            basePrice: res.data.basePrice,
            discountAmount: res.data.discountAmount,
            paymentFee: res.data.paymentFee,
            finalAmount: res.data.finalAmount,
            qrString: res.data.qrString,
            link: res.data.link,
            expiredAt: res.data.expiredAt,
            packageName: res.data.packageName,
            createdAtMs: Date.now(),
          });
        } else {
          localStorage.removeItem(ORDER_STORAGE_KEY);
        }
      } catch (err) {
        console.warn("Gagal memulihkan sesi checkout:", err);
      } finally {
        setLoadingSession(false);
      }
    };

    restoreOrder();
  }, []);

  // Countdown timer toward QRIS expiry
  const activeOrderStatus = activeOrder?.status;
  const activeOrderExpiredAt = activeOrder?.expiredAt;
  const activeOrderId = activeOrder?.orderId;
  const activeOrderCreatedAtMs = activeOrder?.createdAtMs ?? 0;

  useEffect(() => {
    if (activeOrderStatus !== "pending" || !activeOrderExpiredAt) {
      return;
    }

    const expiryMs = new Date(activeOrderExpiredAt).getTime();
    const tick = () => {
      const diff = Math.max(0, expiryMs - Date.now());
      setRemainingMs(diff);
      if (diff === 0) {
        setActiveOrder((prev) =>
          prev && prev.status === "pending" ? { ...prev, status: "expired" } : prev,
        );
        setStatusMessage("QRIS telah kedaluwarsa. Silakan buat QR baru untuk melanjutkan pembayaran.");
      }
    };

    const initTimer = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, [activeOrderId, activeOrderStatus, activeOrderExpiredAt]);

  // Automatic status polling (5s for first 2 minutes, 15s after; pauses when tab hidden)
  const pollTimerRef = useRef<number | null>(null);

  const pollStatusOnce = useCallback(async (orderId: string) => {
    if (typeof document !== "undefined" && document.hidden) return;

    const res = await checkPaymentStatusAction(orderId);
    if (!res.success || !res.status) return;

    if (res.status === "paid") {
      localStorage.removeItem(ORDER_STORAGE_KEY);
      setActiveOrder((prev) => (prev ? { ...prev, status: "paid" } : prev));
      setStatusMessage("Pembayaran berhasil! Kredensial login telah dikirim ke email Anda.");
    } else if (res.status === "expired") {
      setActiveOrder((prev) => (prev ? { ...prev, status: "expired" } : prev));
      setStatusMessage("QRIS telah kedaluwarsa. Silakan buat QR baru.");
    }
  }, []);

  useEffect(() => {
    if (!activeOrderId || activeOrderStatus !== "pending") {
      if (pollTimerRef.current) {
        window.clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      return;
    }

    let cancelled = false;
    const scheduleNext = () => {
      if (cancelled) return;
      const elapsed = Date.now() - activeOrderCreatedAtMs;
      const delay = elapsed <= 2 * 60 * 1000 ? 5000 : 15000;
      pollTimerRef.current = window.setTimeout(async () => {
        await pollStatusOnce(activeOrderId);
        if (!cancelled) scheduleNext();
      }, delay);
    };

    scheduleNext();

    const handleVisibilityChange = () => {
      if (!document.hidden && activeOrderStatus === "pending") {
        pollStatusOnce(activeOrderId);
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      if (pollTimerRef.current) {
        window.clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [activeOrderId, activeOrderStatus, activeOrderCreatedAtMs, pollStatusOnce]);

  const validateForm = () => {
    const newErrors = { fullName: "", whatsapp: "", email: "" };
    let isValid = true;

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Nama Lengkap wajib diisi";
      isValid = false;
    }

    if (!formData.whatsapp.trim()) {
      newErrors.whatsapp = "Nomor WhatsApp wajib diisi";
      isValid = false;
    } else {
      const cleanWa = formData.whatsapp.replace(/\D/g, "");
      if (cleanWa.length < 10 || cleanWa.length > 13) {
        newErrors.whatsapp = "Nomor WhatsApp harus terdiri dari 10-13 digit angka";
        isValid = false;
      }
    }

    if (!formData.email.trim()) {
      newErrors.email = "Alamat Email wajib diisi";
      isValid = false;
    } else {
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(formData.email.trim())) {
        newErrors.email = "Format email tidak valid (contoh: nama@email.com)";
        isValid = false;
      }
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof typeof errors]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSocialChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const cleanValue = value.startsWith("@") ? value.slice(1) : value;
    setFormData((prev) => ({ ...prev, [name]: cleanValue }));
  };

  const handleApplyVoucher = async () => {
    if (!voucherCodeInput.trim()) return;
    setIsValidatingVoucher(true);
    setVoucherMessage(null);

    try {
      const code = voucherCodeInput.trim().toUpperCase();
      const result = await getCheckoutPricingAction(selectedPackage?.id, code);
      if (result.success && result.data) {
        setPricing(result.data);
        setAppliedVoucher({
          code: result.data.voucherCode || code,
          discountNominal: result.data.discountAmount,
        });
        setVoucherMessage({
          type: "success",
          text: `Voucher berhasil digunakan! Diskon Rp ${result.data.discountAmount.toLocaleString("id-ID")}`,
        });
      } else {
        setVoucherMessage({ type: "error", text: result.error || "Voucher tidak valid." });
        setAppliedVoucher(null);
      }
    } catch {
      setVoucherMessage({ type: "error", text: "Gagal memvalidasi voucher." });
    } finally {
      setIsValidatingVoucher(false);
    }
  };

  const handleRemoveVoucher = async () => {
    setAppliedVoucher(null);
    setVoucherCodeInput("");
    setVoucherMessage(null);
    const result = await getCheckoutPricingAction(selectedPackage?.id);
    if (result.success && result.data) {
      setPricing(result.data);
    }
  };

  const extractReferralCode = (val: string): string => {
    const text = val.trim();
    if (text.includes("?ref=") || text.includes("&ref=")) {
      try {
        const urlObj = new URL(text.startsWith("http") ? text : `https://${text}`);
        const refParam = urlObj.searchParams.get("ref");
        if (refParam) return refParam.trim().toUpperCase();
      } catch {
        const match = text.match(/[?&]ref=([^&#\s]+)/i);
        if (match?.[1]) return match[1].trim().toUpperCase();
      }
    }
    return text.toUpperCase();
  };

  const handleApplyReferral = async () => {
    const cleanCode = extractReferralCode(referralCodeInput);
    if (!cleanCode) return;
    if (cleanCode !== referralCodeInput) {
      setReferralCodeInput(cleanCode);
    }
    setIsValidatingReferral(true);
    setReferralMessage(null);

    try {
      const result = await validateReferralCodeAction(cleanCode);
      if (result.success) {
        setAppliedReferral({
          code: result.code!,
          ownerName: result.ownerName!,
        });
        setReferralMessage({ type: "success", text: "Kode referral terpasang" });
      } else {
        setReferralMessage({
          type: "error",
          text: result.error || "Kode referral tidak valid.",
        });
        setAppliedReferral(null);
      }
    } catch {
      setReferralMessage({ type: "error", text: "Gagal memvalidasi kode referral." });
    } finally {
      setIsValidatingReferral(false);
    }
  };

  const handleRemoveReferral = () => {
    setAppliedReferral(null);
    setReferralCodeInput("");
    setReferralMessage(null);
    setIsReferralFromUrl(false);
  };

  const handleGenerateQris = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setError("");
    setInvoiceError(null);

    try {
      const payloadData = {
        ...formData,
        fullName: formData.fullName.trim(),
        stageName: formData.stageName.trim() || formData.fullName.trim(),
        instagram: formData.instagram.replace(/^@+/, "").trim(),
        tiktok: formData.tiktok.replace(/^@+/, "").trim(),
        email: formData.email.trim(),
        whatsapp: formData.whatsapp.trim(),
        profession: formData.profession.trim(),
        packageId: selectedPackage?.id,
        usedVoucherCode: appliedVoucher?.code,
        referralCode: appliedReferral?.code,
      };

      const result = await registerMemberAction(payloadData);

      if (result.success && result.orderId) {
        const orderState: ActiveOrderState = {
          orderId: result.orderId,
          status: result.finalPrice === 0 ? "paid" : "pending",
          basePrice: result.basePrice ?? pricing.basePrice,
          discountAmount: result.discountAmount ?? pricing.discountAmount,
          paymentFee: result.paymentFee ?? pricing.paymentFee,
          finalAmount: result.finalPrice ?? pricing.finalAmount,
          qrString: result.invoice?.qrString ?? null,
          link: result.invoice?.link ?? null,
          expiredAt: result.invoice?.expiredAt ?? null,
          packageName: selectedPackage?.name || pricing.packageName || "Paket Advanced",
          createdAtMs: Date.now(),
        };

        setActiveOrder(orderState);
        if (result.invoiceError) {
          setInvoiceError(result.invoiceError);
        }

        if (orderState.status === "pending") {
          localStorage.setItem(ORDER_STORAGE_KEY, result.orderId);
          setStatusMessage("QRIS siap dipindai. Sistem akan mendeteksi pembayaran Anda secara otomatis.");
        }
      } else {
        setError(result.error || "Gagal memproses pendaftaran.");
      }
    } catch (err) {
      console.error("Error submitting registration:", err);
      setError("Terjadi kesalahan sistem, silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetryOrRenewInvoice = async () => {
    if (!activeOrder || isRetryingInvoice) return;
    setIsRetryingInvoice(true);
    setInvoiceError(null);

    try {
      const res = await createMayarInvoiceAction(activeOrder.orderId);
      if (res.success && res.data) {
        setActiveOrder((prev) =>
          prev
            ? {
                ...prev,
                status: "pending",
                qrString: res.data!.qrString,
                link: res.data!.link,
                expiredAt: res.data!.expiredAt,
                finalAmount: res.data!.amount,
                paymentFee: res.data!.paymentFee,
                createdAtMs: Date.now(),
              }
            : prev,
        );
        setStatusMessage("QRIS baru berhasil dibuat. Silakan pindai untuk menyelesaikan pembayaran.");
      } else {
        setInvoiceError(res.error || "Gagal membuat QRIS baru. Silakan coba lagi.");
      }
    } catch {
      setInvoiceError("Gagal menghubungi server pembayaran. Silakan coba lagi.");
    } finally {
      setIsRetryingInvoice(false);
    }
  };

  if (loadingSession) {
    return (
      <div className="min-h-screen bg-white text-[#2c2c2c] dark:bg-[#2c2c2c] dark:text-white flex items-center justify-center font-sans">
        <div className="text-center">
          <svg className="animate-spin h-8 w-8 text-black dark:text-white mx-auto mb-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <p className="text-zinc-500 dark:text-zinc-400 text-xs font-mono uppercase tracking-widest animate-pulse">
            Memuat sesi pendaftaran...
          </p>
        </div>
      </div>
    );
  }

  const renderQrisPanel = () => {
    if (!activeOrder) return null;

    if (activeOrder.status === "expired") {
      return (
        <div className="w-full max-w-xs mx-auto border border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/30 p-6 text-center space-y-4 rounded-none">
          <AlertTriangle className="w-8 h-8 text-amber-600 dark:text-amber-400 mx-auto" />
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-zinc-900 dark:text-white">
              QRIS Kedaluwarsa
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
              Batas waktu pembayaran telah habis. Buat QR baru untuk melanjutkan dari pesanan yang sama.
            </p>
          </div>
          {invoiceError && (
            <p className="text-[11px] font-mono text-[#bc151b]">{invoiceError}</p>
          )}
          <button
            type="button"
            onClick={handleRetryOrRenewInvoice}
            disabled={isRetryingInvoice}
            className="w-full py-3 bg-black dark:bg-white text-white dark:text-black hover:bg-[#bc151b] hover:text-white font-bold text-[11px] uppercase tracking-widest rounded-none transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRetryingInvoice ? "animate-spin" : ""}`} />
            {isRetryingInvoice ? "Membuat QR Baru..." : "Buat QR Baru"}
          </button>
        </div>
      );
    }

    if (invoiceError && !activeOrder.qrString && !activeOrder.link) {
      return (
        <div className="w-full max-w-xs mx-auto border border-red-300 dark:border-red-800 bg-red-50/60 dark:bg-red-950/20 p-6 text-center space-y-4 rounded-none">
          <AlertTriangle className="w-8 h-8 text-[#bc151b] mx-auto" />
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-zinc-900 dark:text-white">
              QRIS Belum Terbentuk
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">{invoiceError}</p>
          </div>
          <button
            type="button"
            onClick={handleRetryOrRenewInvoice}
            disabled={isRetryingInvoice}
            className="w-full py-3 bg-black dark:bg-white text-white dark:text-black hover:bg-[#bc151b] hover:text-white font-bold text-[11px] uppercase tracking-widest rounded-none transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRetryingInvoice ? "animate-spin" : ""}`} />
            {isRetryingInvoice ? "Mencoba Lagi..." : "Coba Lagi"}
          </button>
        </div>
      );
    }

    return (
      <div className="w-full max-w-xs mx-auto border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#1a1a1a] p-5 text-center space-y-4 rounded-none">
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2.5 text-[10px] font-mono uppercase tracking-widest">
          <span className="font-bold text-zinc-900 dark:text-white">QRIS Dinamis</span>
          {activeOrder.expiredAt && (
            <span className="flex items-center gap-1 text-[#bc151b] font-bold tabular-nums">
              <Clock className="w-3 h-3" />
              {formatCountdown(remainingMs)}
            </span>
          )}
        </div>

        {activeOrder.qrString ? (
          <div className="bg-white p-4 inline-block border border-zinc-200">
            <QRCodeSVG
              value={activeOrder.qrString}
              size={220}
              level="M"
              aria-label={`Kode QRIS pembayaran pesanan ${activeOrder.orderId} sebesar Rp ${activeOrder.finalAmount.toLocaleString("id-ID")}`}
            />
          </div>
        ) : (
          <div className="py-4 space-y-3">
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Pindai QRIS langsung di halaman pembayaran Mayar.
            </p>
            {activeOrder.link && (
              <a
                href={activeOrder.link}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 bg-black dark:bg-white text-white dark:text-black hover:bg-[#bc151b] hover:text-white font-bold text-[11px] uppercase tracking-widest rounded-none transition-all flex items-center justify-center gap-2"
              >
                Bayar di Halaman Mayar
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}

        <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 space-y-1">
          <p className="font-bold text-zinc-900 dark:text-white text-sm">
            Rp {activeOrder.finalAmount.toLocaleString("id-ID")}
          </p>
          <p className="text-[10px]">Mendukung semua e-wallet & m-banking berlogo QRIS</p>
        </div>

        {activeOrder.qrString && activeOrder.link && (
          <a
            href={activeOrder.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-zinc-500 hover:text-[#bc151b] underline"
          >
            Buka di Halaman Mayar
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-white text-[#2c2c2c] dark:bg-[#2c2c2c] dark:text-white font-sans transition-colors duration-300 selection:bg-[#2c2c2c] selection:text-white dark:selection:bg-white dark:selection:text-[#2c2c2c]">
      <main className="max-w-5xl mx-auto px-4 py-6 md:py-8">
        <div className="flex items-center gap-3.5 mb-6 md:mb-8 pb-4 border-b border-[#2c2c2c]/10 dark:border-white/10">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800/80 flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
            title="Kembali"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="font-sans text-2xl md:text-3xl font-black uppercase tracking-tighter text-[#2c2c2c] dark:text-white leading-[0.95]">
              PENDAFTARAN PANGGUNG KREATOR MEMBERSHIP
            </h1>
            <p className="font-sans text-[11px] md:text-xs uppercase tracking-wider text-[#2c2c2c]/60 dark:text-white/60 mt-1.5 leading-relaxed font-medium">
              {activeOrder?.status === "paid"
                ? "Pembayaran berhasil diverifikasi otomatis."
                : activeOrder
                  ? "Pindai QRIS untuk menyelesaikan pembayaran secara otomatis."
                  : "Lengkapi data diri lo dan selesaikan pembayaran QRIS untuk bergabung."}
            </p>
          </div>
        </div>

        {/* Live status announcer for screen readers (NFR-09) */}
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {statusMessage}
        </div>

        {activeOrder?.status === "paid" ? (
          /* TAHAP 4: PEMBAYARAN BERHASIL (OTOMATIS) */
          <div className="max-w-xl mx-auto border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#1a1a1a] p-6 md:p-8 rounded-none space-y-6 text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 dark:text-emerald-400 mx-auto" />
            <div className="space-y-2">
              <h2 className="font-title font-bold text-sm uppercase tracking-[0.2em] text-zinc-900 dark:text-white">
                Pembayaran Berhasil
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Akun Panggung Kreator Akademi Anda telah aktif secara otomatis. Kredensial login (email, username, dan password) sudah kami kirimkan ke email yang Anda daftarkan.
              </p>
            </div>
            <div className="bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-4 text-xs font-mono text-left space-y-1.5">
              <div className="flex justify-between">
                <span className="text-zinc-500">Order ID</span>
                <span className="font-bold">{activeOrder.orderId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Paket</span>
                <span className="font-bold">{activeOrder.packageName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Total Dibayar</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  Rp {activeOrder.finalAmount.toLocaleString("id-ID")}
                </span>
              </div>
            </div>
            <Link
              href="/login"
              className="w-full py-3.5 bg-black dark:bg-white text-white dark:text-black hover:bg-[#bc151b] hover:text-white font-bold text-[11px] uppercase tracking-widest rounded-none transition-all inline-flex items-center justify-center"
            >
              Masuk ke Akun Saya &rarr;
            </Link>
          </div>
        ) : activeOrder ? (
          /* TAHAP 3: LAYAR PEMBAYARAN QRIS DINAMIS MAYAR (TANPA KODE UNIK & TANPA KONFIRMASI WA) */
          <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-stretch w-full max-w-5xl mx-auto">
            <div className="w-full lg:w-7/12 flex flex-col justify-between space-y-4 lg:border-r lg:border-zinc-200 dark:lg:border-zinc-800 lg:pr-8">
              <div className="space-y-4">
                <div className="flex items-center gap-3 border-b border-zinc-200 dark:border-white/10 pb-3">
                  <div className="w-5 h-5 rounded-none bg-black dark:bg-white text-white dark:text-black flex items-center justify-center text-[10px] font-bold">
                    ✓
                  </div>
                  <div>
                    <h2 className="font-title font-bold text-xs uppercase tracking-[0.2em] text-zinc-900 dark:text-white">
                      Menunggu Pembayaran QRIS
                    </h2>
                    <p className="text-[10px] text-zinc-400 uppercase tracking-wider font-mono">
                      Order {activeOrder.orderId} · Verifikasi Otomatis
                    </p>
                  </div>
                </div>

                {/* Rincian Tagihan */}
                <div className="bg-zinc-50 dark:bg-zinc-900/60 rounded-none p-4 border border-zinc-300 dark:border-zinc-700 text-xs">
                  <div className="flex justify-between items-center mb-2 font-bold text-zinc-900 dark:text-white uppercase tracking-wider">
                    <span>Panggung Kreator Akademi</span>
                    <span className="font-mono text-[11px]">({activeOrder.packageName})</span>
                  </div>
                  <div className="space-y-1.5 text-zinc-600 dark:text-zinc-400 text-xs font-mono">
                    <div className="flex justify-between">
                      <span>Harga Paket</span>
                      <span>Rp {activeOrder.basePrice.toLocaleString("id-ID")}</span>
                    </div>
                    {activeOrder.discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                        <span>Diskon Voucher</span>
                        <span>- Rp {activeOrder.discountAmount.toLocaleString("id-ID")}</span>
                      </div>
                    )}
                    {activeOrder.paymentFee > 0 && (
                      <div className="flex justify-between">
                        <span>Biaya Layanan QRIS (0,7%)</span>
                        <span>+ Rp {activeOrder.paymentFee.toLocaleString("id-ID")}</span>
                      </div>
                    )}
                  </div>
                  <div className="border-t border-zinc-200 dark:border-zinc-800 my-2.5 pt-2.5 flex justify-between items-center font-bold text-zinc-900 dark:text-white text-sm">
                    <span className="uppercase tracking-wider text-xs">Total Pembayaran</span>
                    <span className="text-[#bc151b] text-base font-mono">
                      Rp {activeOrder.finalAmount.toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>

                {/* QRIS Panel (Mobile) */}
                <div className="lg:hidden mt-2">{renderQrisPanel()}</div>

                {/* Cara Pembayaran */}
                <div className="text-xs text-zinc-600 dark:text-zinc-400 space-y-2 border-t border-zinc-200 dark:border-zinc-800 pt-3">
                  <div className="flex gap-2">
                    <span className="font-bold text-zinc-900 dark:text-white font-mono">01.</span>
                    <span>Buka aplikasi m-banking atau e-wallet (GoPay, OVO, DANA, ShopeePay, BCA, Mandiri, dll).</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="font-bold text-zinc-900 dark:text-white font-mono">02.</span>
                    <span>Pindai kode QRIS dan konfirmasi pembayaran sebesar <strong className="font-mono text-zinc-900 dark:text-white">Rp {activeOrder.finalAmount.toLocaleString("id-ID")}</strong>.</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="font-bold text-zinc-900 dark:text-white font-mono">03.</span>
                    <span>Tunggu beberapa detik — status pembayaran akan terverifikasi otomatis dan kredensial login dikirim langsung ke email Anda.</span>
                  </div>
                </div>
              </div>

              <div className="flex mb-2 items-center gap-1.5 justify-center text-[10px] text-zinc-400 uppercase tracking-widest font-mono pt-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Menunggu konfirmasi otomatis dari Mayar Payment</span>
              </div>
            </div>

            {/* QRIS Panel (Desktop) */}
            <div className="hidden lg:flex w-full lg:w-5/12 flex-col justify-center items-center space-y-4 lg:pl-8">
              {renderQrisPanel()}
            </div>
          </div>
        ) : (
          /* TAHAP 1-2: FORM DATA DIRI & RINGKASAN PEMBAYARAN */
          <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
            <div className="w-full lg:w-3/5">
              <div className="bg-white dark:bg-[#1a1a1a] border border-zinc-300 dark:border-zinc-700 rounded-none p-6 md:p-8 transition-colors duration-300">
                <h2 className="font-title font-bold text-xs uppercase tracking-[0.2em] text-zinc-900 dark:text-white mb-6 flex items-center gap-3 border-b border-zinc-300 dark:border-zinc-700 pb-4">
                  <span className="w-5 h-5 rounded-none bg-black dark:bg-white text-white dark:text-black flex items-center justify-center text-[10px] font-bold font-mono">1</span>
                  Informasi Personal
                </h2>

                {error && (
                  <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-none text-xs text-[#bc151b] flex items-center gap-2 font-medium">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {error}
                  </div>
                )}

                <form id="checkout-form" onSubmit={handleGenerateQris} className="space-y-6" noValidate>
                  <InputLine
                    label="NAMA LENGKAP *"
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Sesuai KTP/Identitas"
                    error={errors.fullName}
                    focusClassName="focus-within:border-[#bc151b] dark:focus-within:border-[#bc151b]"
                    required
                  />

                  <InputLine
                    label="NAMA PANGGUNG"
                    type="text"
                    name="stageName"
                    value={formData.stageName}
                    onChange={handleChange}
                    placeholder="Nama panggilan/panggung"
                    focusClassName="focus-within:border-[#bc151b] dark:focus-within:border-[#bc151b]"
                  />

                  <PhoneNumberLine
                    label="NOMOR WHATSAPP *"
                    name="whatsapp"
                    value={formData.whatsapp}
                    onChange={(formattedVal) => {
                      setFormData((prev) => ({ ...prev, whatsapp: formattedVal }));
                      if (errors.whatsapp) {
                        setErrors((prev) => ({ ...prev, whatsapp: "" }));
                      }
                    }}
                    error={errors.whatsapp}
                    focusClassName="focus-within:border-[#bc151b] dark:focus-within:border-[#bc151b]"
                  />

                  <InputLine
                    label="ALAMAT EMAIL *"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="email@contoh.com"
                    error={errors.email}
                    focusClassName="focus-within:border-[#bc151b] dark:focus-within:border-[#bc151b]"
                    required
                  />

                  <InputLine
                    label="AKUN INSTAGRAM"
                    type="text"
                    name="instagram"
                    value={formData.instagram}
                    onChange={handleSocialChange}
                    placeholder="username"
                    prefixText="@"
                    focusClassName="focus-within:border-[#bc151b] dark:focus-within:border-[#bc151b]"
                  />

                  <InputLine
                    label="AKUN TIKTOK"
                    type="text"
                    name="tiktok"
                    value={formData.tiktok}
                    onChange={handleSocialChange}
                    placeholder="username"
                    prefixText="@"
                    focusClassName="focus-within:border-[#bc151b] dark:focus-within:border-[#bc151b]"
                  />

                  <InputLine
                    label="PROFESI SAAT INI"
                    type="text"
                    name="profession"
                    value={formData.profession}
                    onChange={handleChange}
                    placeholder="Contoh: Content Creator, Mahasiswa, Karyawan, dsb."
                    focusClassName="focus-within:border-[#bc151b] dark:focus-within:border-[#bc151b]"
                  />
                </form>
              </div>
            </div>

            {/* Kolom Kanan: Ringkasan Pembayaran (dihitung di backend) */}
            <div className="w-full lg:w-2/5">
              <div className="bg-white dark:bg-[#1a1a1a] border border-zinc-300 dark:border-zinc-700 rounded-none p-5 md:p-6 sticky top-28 transition-colors duration-300">
                <h2 className="font-title font-bold text-xs uppercase tracking-[0.2em] text-zinc-900 dark:text-white mb-6 flex items-center gap-3 border-b border-zinc-300 dark:border-zinc-700 pb-4">
                  <span className="w-5 h-5 rounded-none bg-black dark:bg-white text-white dark:text-black flex items-center justify-center text-[10px] font-bold font-mono">2</span>
                  Pembayaran (QRIS)
                </h2>

                <div className="mb-4">
                  <div className="flex justify-between items-center mb-3">
                    <div>
                      <h3 className="font-bold text-sm text-zinc-800 dark:text-zinc-100">Panggung Kreator Akademi</h3>
                      <button
                        type="button"
                        onClick={() => setIsBenefitsModalOpen(true)}
                        className="text-xs text-zinc-500 dark:text-zinc-400 hover:text-[#bc151b] transition-colors cursor-pointer flex items-center gap-1 font-semibold underline decoration-dotted text-left uppercase tracking-wider"
                      >
                        {selectedPackage?.name || pricing.packageName || "Paket Advanced"}
                      </button>
                    </div>
                    <span className="font-bold text-sm text-zinc-800 dark:text-zinc-100 font-mono">
                      Rp {pricing.basePrice.toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>

                <div className="border-t border-b border-zinc-300 dark:border-zinc-700 py-3.5 mb-4 space-y-3">
                  <div className="space-y-1.5 font-mono text-xs">
                    <div className="flex justify-between items-center text-zinc-600 dark:text-zinc-400">
                      <span className="font-sans uppercase tracking-wider text-[11px]">Harga Paket</span>
                      <span>Rp {pricing.basePrice.toLocaleString("id-ID")}</span>
                    </div>
                    {appliedVoucher && pricing.discountAmount > 0 && (
                      <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400 font-semibold">
                        <span className="font-sans uppercase tracking-wider text-[11px]">
                          Diskon ({appliedVoucher.code})
                        </span>
                        <span>- Rp {pricing.discountAmount.toLocaleString("id-ID")}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center text-zinc-600 dark:text-zinc-400 pb-1">
                      <span className="font-sans uppercase tracking-wider text-[11px]">
                        Biaya Layanan QRIS (0,7%)
                      </span>
                      <span>+ Rp {pricing.paymentFee.toLocaleString("id-ID")}</span>
                    </div>
                    <div className="flex justify-between items-center font-bold text-sm mt-2 text-zinc-900 dark:text-white border-t border-zinc-200 dark:border-zinc-800 pt-2.5">
                      <span className="uppercase tracking-wider">Total Pembayaran</span>
                      <span className="text-[#bc151b] text-base font-mono">
                        Rp {pricing.finalAmount.toLocaleString("id-ID")}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-zinc-200 dark:border-zinc-800 my-3" />

                  {/* Input Voucher */}
                  <div className="pb-3 border-b border-zinc-200 dark:border-zinc-800">
                    {appliedVoucher ? (
                      <div className="flex items-center justify-between bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-300 dark:border-zinc-700 rounded-none px-3 py-2">
                        <span className="text-zinc-900 dark:text-white text-xs font-bold font-mono uppercase tracking-wider">
                          ✓ {appliedVoucher.code} Terpasang
                        </span>
                        <button
                          type="button"
                          onClick={handleRemoveVoucher}
                          className="text-zinc-500 hover:text-[#bc151b] text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    ) : !showVoucherInput ? (
                      <button
                        type="button"
                        onClick={() => setShowVoucherInput(true)}
                        className="text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white transition-colors cursor-pointer flex items-center gap-1"
                      >
                        + Punya Kode Voucher?
                      </button>
                    ) : (
                      <div className="flex items-end gap-2 w-full">
                        <div className="flex-1">
                          <InputLine
                            label="KODE VOUCHER"
                            type="text"
                            value={voucherCodeInput}
                            onChange={(e) => setVoucherCodeInput(e.target.value.toUpperCase())}
                            placeholder="MASUKKAN KODE"
                            focusClassName="focus-within:border-[#bc151b] dark:focus-within:border-[#bc151b]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleApplyVoucher}
                          disabled={isValidatingVoucher || !voucherCodeInput.trim()}
                          className="bg-black dark:bg-white text-white dark:text-black hover:bg-[#bc151b] hover:text-white px-4 py-2 rounded-none text-[10px] uppercase tracking-widest font-bold transition-all disabled:opacity-50 cursor-pointer h-[34px] flex items-center justify-center shrink-0 mb-0.5"
                        >
                          {isValidatingVoucher ? "Cek..." : "Terapkan"}
                        </button>
                      </div>
                    )}
                    {voucherMessage && (
                      <p className={`mt-1.5 text-[10px] font-mono ${voucherMessage.type === "error" ? "text-red-500" : "text-emerald-500"}`}>
                        {voucherMessage.text}
                      </p>
                    )}
                  </div>

                  {/* Input Kode Referral */}
                  <div className="pb-1">
                    {appliedReferral && !isReferralFromUrl ? (
                      <div className="flex items-center justify-between bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-300 dark:border-zinc-700 rounded-none px-3 py-2">
                        <span className="text-zinc-900 dark:text-white text-xs font-bold font-mono uppercase tracking-wider">
                          {appliedReferral.code} ({appliedReferral.ownerName})
                        </span>
                        <button
                          type="button"
                          onClick={handleRemoveReferral}
                          className="text-zinc-500 hover:text-[#bc151b] text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    ) : !showReferralInput ? (
                      <button
                        type="button"
                        onClick={() => setShowReferralInput(true)}
                        className="text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white transition-colors cursor-pointer flex items-center gap-1"
                      >
                        + Punya Kode Referral?
                      </button>
                    ) : (
                      <div className="flex items-end gap-2 w-full">
                        <div className="flex-1">
                          <InputLine
                            label={isReferralFromUrl ? "KODE REFERRAL (DARI LINK)" : "KODE REFERRAL (OPSIONAL)"}
                            type="text"
                            value={referralCodeInput}
                            disabled={isReferralFromUrl}
                            onChange={(e) => {
                              const raw = e.target.value;
                              if (raw.includes("?ref=") || raw.includes("&ref=")) {
                                setReferralCodeInput(extractReferralCode(raw));
                              } else {
                                setReferralCodeInput(raw.toUpperCase());
                              }
                            }}
                            placeholder="Contoh: RIZAL2026"
                            focusClassName="focus-within:border-[#bc151b] dark:focus-within:border-[#bc151b]"
                            className={isReferralFromUrl ? "opacity-75 cursor-not-allowed font-semibold text-blue-600 dark:text-blue-400 select-none" : ""}
                          />
                        </div>
                        {isReferralFromUrl ? (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800/50 rounded-none px-3 py-1.5 flex items-center shrink-0 mb-0.5 h-[34px] font-mono">
                            Terpasang
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={handleApplyReferral}
                            disabled={isValidatingReferral || !referralCodeInput.trim()}
                            className="bg-black dark:bg-white text-white dark:text-black hover:bg-[#bc151b] hover:text-white px-4 py-2 rounded-none text-[10px] uppercase tracking-widest font-bold transition-all disabled:opacity-50 cursor-pointer h-[34px] flex items-center justify-center shrink-0 mb-0.5"
                          >
                            {isValidatingReferral ? "Cek..." : "Gunakan"}
                          </button>
                        )}
                      </div>
                    )}
                    {referralMessage && (
                      <p className={`mt-1.5 text-[10px] font-mono ${referralMessage.type === "error" ? "text-red-500" : "text-blue-500"}`}>
                        {referralMessage.text}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  form="checkout-form"
                  disabled={isSubmitting}
                  className="w-full py-3.5 bg-black dark:bg-white text-white dark:text-black hover:bg-[#bc151b] dark:hover:bg-[#bc151b] hover:text-white dark:hover:text-white font-bold text-[11px] uppercase tracking-widest rounded-none transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer border border-transparent"
                >
                  {isSubmitting ? "Membuat QRIS..." : "Daftar & Bayar dengan QRIS"}
                </button>

                <div className="mt-3.5 text-[10px] text-zinc-500 font-mono leading-normal">
                  Pembayaran QRIS diproses melalui Mayar dan diverifikasi otomatis. Kredensial login langsung dikirim ke email setelah pembayaran berhasil.
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Modal
        isOpen={isBenefitsModalOpen}
        onClose={() => setIsBenefitsModalOpen(false)}
        title="Fasilitas Termasuk"
        subtitle={selectedPackage?.name || "Paket Advanced"}
      >
        <div className="space-y-3">
          {selectedPackage?.benefits ? (
            selectedPackage.benefits.map(
              (benefit, idx: number) =>
                benefit.isIncluded && (
                  <div key={idx} className="flex items-start gap-2.5 text-xs text-zinc-700 dark:text-zinc-300 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{benefit.text}</span>
                  </div>
                ),
            )
          ) : (
            <div className="flex items-start gap-2.5 text-xs text-zinc-700 dark:text-zinc-300 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>Akses Penuh Keanggotaan Panggung Kreator</span>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
