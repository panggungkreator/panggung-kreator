"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  TrendingUp,
  Clock,
  CheckCircle2,
  Search,
  ExternalLink,
  RefreshCw,
  Eye,
  Gift,
  Copy,
  Check,
  AlertCircle,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { checkMayarStatusAdminAction } from "@/lib/actions/checkout-actions";
import { Modal, ModalSection } from "@/components/ui/Modal";

export interface PaymentDeliveryInfo {
  transaction_id: string;
  status: "processing" | "completed" | "failed" | string;
  source: "webhook" | "poll" | "admin_check" | string;
  attempt_count: number;
  last_error: string | null;
  completed_at: string | null;
  updated_at: string | null;
}

export interface AdminPaymentTransaction {
  id: string;
  member_id: string;
  package_id: string | null;
  voucher_id: string | null;
  referral_code: string | null;
  referred_by_id: string | null;
  commission_earned: number;
  referral_credit_used: number;
  referrer_name: string | null;
  referrer_email: string | null;
  order_id: string;
  status: string;
  gross_amount: number;
  discount_amount: number;
  payment_fee: number;
  unique_code: number;
  final_amount: number;
  payment_method: string;
  mayar_invoice_id: string | null;
  mayar_transaction_id: string | null;
  payment_link: string | null;
  last_checked_at: string | null;
  paid_at: string | null;
  expired_at: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  member_name: string;
  member_stage_name: string | null;
  member_username: string | null;
  member_email: string;
  member_whatsapp: string | null;
  member_payment_status: string;
  member_tier: string;
  member_registered_at: string;
  package_name: string;
  package_tier: string;
  delivery: PaymentDeliveryInfo | null;
}

interface PaymentClientProps {
  initialTransactions: AdminPaymentTransaction[];
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);

const formatDateTime = (dateStr: string | null | undefined) => {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
};

export default function PaymentClient({ initialTransactions }: PaymentClientProps) {
  const router = useRouter();
  const transactions = initialTransactions;
  const [activeTab, setActiveTab] = useState<"pending" | "all">("pending");
  const [search, setSearch] = useState("");
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [detailTxId, setDetailTxId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const detailTx = useMemo(
    () => (detailTxId ? transactions.find((t) => t.id === detailTxId) ?? null : null),
    [transactions, detailTxId],
  );

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast.success("Disalin ke clipboard");
      window.setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      toast.error("Gagal menyalin teks");
    }
  };

  const handleCheckMayarStatus = async (tx: AdminPaymentTransaction) => {
    if (checkingId) return;
    setCheckingId(tx.id);
    try {
      const res = await checkMayarStatusAdminAction(tx.id);
      if (res.success) {
        toast.success(res.message || "Status pembayaran diperbarui.");
        router.refresh();
      } else {
        toast.error(res.error || "Gagal memeriksa status ke Mayar.");
      }
    } catch {
      toast.error("Terjadi kesalahan koneksi saat memeriksa status Mayar.");
    } finally {
      setCheckingId(null);
    }
  };

  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const paidTxs = transactions.filter((t) => t.status === "paid");
    const pendingTxs = transactions.filter((t) => t.status === "pending");

    const todayRevenue = paidTxs
      .filter((t) => t.paid_at && new Date(t.paid_at) >= today)
      .reduce((sum, t) => sum + t.final_amount, 0);

    const monthRevenue = paidTxs
      .filter((t) => t.paid_at && new Date(t.paid_at) >= startOfMonth)
      .reduce((sum, t) => sum + t.final_amount, 0);

    return {
      todayRevenue,
      monthRevenue,
      pendingCount: pendingTxs.length,
    };
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      const matchesTab = activeTab === "pending" ? tx.status === "pending" : true;
      if (!matchesTab) return false;
      if (!q) return true;
      return (
        tx.order_id.toLowerCase().includes(q) ||
        tx.member_name.toLowerCase().includes(q) ||
        tx.member_email.toLowerCase().includes(q) ||
        tx.package_name.toLowerCase().includes(q) ||
        (tx.mayar_invoice_id && tx.mayar_invoice_id.toLowerCase().includes(q)) ||
        (tx.mayar_transaction_id && tx.mayar_transaction_id.toLowerCase().includes(q)) ||
        (tx.referral_code && tx.referral_code.toLowerCase().includes(q)) ||
        (tx.referrer_name && tx.referrer_name.toLowerCase().includes(q))
      );
    });
  }, [transactions, activeTab, search]);

  const renderStatusBadge = (status: string) => {
    if (status === "paid") {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
          <CheckCircle2 className="w-3 h-3" /> Lunas
        </span>
      );
    }
    if (status === "expired") {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700">
          <XCircle className="w-3 h-3" /> Kedaluwarsa
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
        <Clock className="w-3 h-3" /> Pending
      </span>
    );
  };

  const renderDeliveryBadge = (delivery: PaymentDeliveryInfo | null) => {
    if (!delivery) return null;
    if (delivery.status === "completed") {
      return (
        <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
          Delivery: OK ({delivery.source})
        </span>
      );
    }
    if (delivery.status === "failed") {
      return (
        <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-md bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/20">
          Delivery: Failed ({delivery.attempt_count}x)
        </span>
      );
    }
    return (
      <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20">
        Delivery: Processing
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 pb-4 border-b border-border-default">
        <div>
          <span className="text-[9px] uppercase tracking-[0.25em] font-bold text-text-muted">
            [ AKADEMI · MAYAR QRIS ]
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary mt-1">
            Monitor Pembayaran & Proses Pendaftaran
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Pelunasan berjalan otomatis via polling & webhook Mayar. Gunakan Detail Proses atau Cek Status Mayar untuk melacak invoice.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            router.refresh();
            toast.success("Data pembayaran diperbarui");
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-bg-well border border-border-default hover:border-text-primary text-xs font-bold text-text-primary transition-colors cursor-pointer self-start xl:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Segarkan Data
        </button>
      </div>

      {/* Summary Header Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-bg-card border border-border-default rounded-2xl p-5 flex flex-col justify-between min-h-[120px]">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-text-secondary">Total Masuk Hari Ini</span>
            <div className="p-1.5 rounded-lg bg-bg-well text-text-secondary">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="my-2">
            <span className="text-3xl font-extrabold tracking-tight text-text-primary">
              {formatCurrency(stats.todayRevenue)}
            </span>
          </div>
          <p className="text-[10px] text-text-secondary">Akumulasi pembayaran lunas hari ini</p>
        </div>

        <div className="bg-bg-card border border-border-default rounded-2xl p-5 flex flex-col justify-between min-h-[120px]">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-text-secondary">Total Masuk Bulan Ini</span>
            <div className="p-1.5 rounded-lg bg-bg-well text-text-secondary">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="my-2">
            <span className="text-3xl font-extrabold tracking-tight text-text-primary">
              {formatCurrency(stats.monthRevenue)}
            </span>
          </div>
          <p className="text-[10px] text-text-secondary">Akumulasi pembayaran lunas bulan ini</p>
        </div>

        <div className="bg-bg-card border border-border-default rounded-2xl p-5 flex flex-col justify-between min-h-[120px]">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-text-secondary">Menunggu Pembayaran</span>
            <div className="p-1.5 rounded-lg bg-bg-well text-text-secondary">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="my-2">
            <span className="text-3xl font-extrabold tracking-tight text-text-primary">
              {stats.pendingCount.toLocaleString("id-ID")}
            </span>
          </div>
          <p className="text-[10px] text-text-secondary">Transaksi QRIS belum terbayar</p>
        </div>
      </div>

      {/* Tabs & Search Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-1 border-b border-border-default">
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => setActiveTab("pending")}
            className={`pb-2.5 text-xs font-bold uppercase tracking-wider transition-all relative cursor-pointer ${
              activeTab === "pending"
                ? "text-text-primary border-b-2 border-text-primary"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            Pending ({stats.pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`pb-2.5 text-xs font-bold uppercase tracking-wider transition-all relative cursor-pointer ${
              activeTab === "all"
                ? "text-text-primary border-b-2 border-text-primary"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            Semua Transaksi ({transactions.length})
          </button>
        </div>

        <div className="relative w-full sm:w-[320px]">
          <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-text-muted">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari order, invoice Mayar, member, referral..."
            className="bg-bg-well border border-border-default rounded-full py-2 pl-9 pr-4 text-xs w-full text-text-primary focus:outline-none focus:border-text-primary transition-colors"
          />
        </div>
      </div>

      {/* Transaction List */}
      {filteredTransactions.length === 0 ? (
        <div className="bg-bg-card border border-border-default rounded-2xl p-10 text-center text-xs text-text-secondary">
          Tidak ada data transaksi yang cocok dengan filter saat ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredTransactions.map((tx) => (
            <div
              key={tx.id}
              className="bg-bg-card border border-border-default rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-text-primary/30 transition-colors shadow-xs"
            >
              <div className="space-y-3">
                {/* Header */}
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-text-secondary uppercase tracking-wider font-mono block truncate">
                      {tx.order_id}
                    </span>
                    <span className="text-[10px] text-text-muted font-mono">
                      Daftar: {formatDateTime(tx.created_at)}
                    </span>
                  </div>
                  {renderStatusBadge(tx.status)}
                </div>

                {/* Member & Package */}
                <div>
                  <h3 className="text-sm font-extrabold text-text-primary leading-tight truncate">
                    {tx.member_name}
                  </h3>
                  <p className="text-[11px] text-text-secondary mt-0.5 truncate">{tx.member_email}</p>
                  <div className="mt-2.5 py-2 px-3 bg-bg-well border border-border-default rounded-xl flex items-center justify-between text-xs">
                    <span className="font-semibold text-text-secondary truncate pr-2">{tx.package_name}</span>
                    <span className="font-black text-text-primary font-mono shrink-0">
                      {formatCurrency(tx.final_amount)}
                    </span>
                  </div>
                </div>

                {/* Method + Delivery + Invoice Badges */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-md bg-bg-well text-text-secondary border border-border-default">
                    {tx.payment_method}
                  </span>
                  {tx.payment_fee > 0 && (
                    <span className="text-[9px] font-mono px-2 py-0.5 rounded-md bg-bg-well text-text-muted border border-border-default">
                      Fee QRIS: {formatCurrency(tx.payment_fee)}
                    </span>
                  )}
                  {tx.unique_code > 0 && (
                    <span className="text-[9px] font-mono px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-text-muted">
                      Kode Unik (Lama): {tx.unique_code}
                    </span>
                  )}
                  {renderDeliveryBadge(tx.delivery)}
                </div>

                {/* Referral Info */}
                {tx.referral_code && (
                  <div className="p-2.5 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/40 rounded-xl flex items-center justify-between text-[10px]">
                    <span className="inline-flex items-center gap-1 font-bold text-blue-700 dark:text-blue-400">
                      <Gift size={12} /> {tx.referral_code}
                    </span>
                    <span className="text-zinc-600 dark:text-zinc-400 truncate max-w-[140px]">
                      {tx.referrer_name || "Referral"}
                    </span>
                  </div>
                )}

                {/* Quick timestamps */}
                <div className="text-[10px] font-mono text-text-muted space-y-0.5 pt-1 border-t border-border-default/60">
                  {tx.expired_at && (
                    <div className="flex justify-between">
                      <span>Expired QR:</span>
                      <span>{formatDateTime(tx.expired_at)}</span>
                    </div>
                  )}
                  {tx.paid_at && (
                    <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                      <span>Lunas:</span>
                      <span>{formatDateTime(tx.paid_at)}</span>
                    </div>
                  )}
                  {tx.last_checked_at && (
                    <div className="flex justify-between">
                      <span>Cek Mayar:</span>
                      <span>{formatDateTime(tx.last_checked_at)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions (No manual approve button!) */}
              <div className="flex items-center gap-2 pt-3 border-t border-border-default/60">
                {tx.status === "pending" && tx.mayar_transaction_id && (
                  <button
                    type="button"
                    onClick={() => handleCheckMayarStatus(tx)}
                    disabled={checkingId !== null}
                    className="flex-1 py-2 px-3 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:bg-[#bc151b] dark:hover:bg-[#bc151b] dark:hover:text-white text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${checkingId === tx.id ? "animate-spin" : ""}`} />
                    {checkingId === tx.id ? "Mengecek..." : "Cek Status Mayar"}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setDetailTxId(tx.id)}
                  className={`${
                    tx.status === "pending" && tx.mayar_transaction_id ? "" : "flex-1"
                  } py-2 px-3 rounded-xl bg-bg-well border border-border-default hover:border-text-primary text-text-primary text-[11px] font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Detail Proses
                </button>

                {tx.payment_link && (
                  <a
                    href={tx.payment_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-xl bg-bg-well border border-border-default hover:border-text-primary text-text-secondary hover:text-text-primary transition-colors"
                    title="Buka Invoice Mayar"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* DETAIL PROSES PENDAFTARAN & PEMBAYARAN MODAL */}
      <Modal
        isOpen={!!detailTx}
        onClose={() => setDetailTxId(null)}
        maxWidth="max-w-3xl"
        icon={(detailTx?.member_name || "P")[0].toUpperCase()}
        title={detailTx?.member_name || "Detail Pembayaran"}
        subtitle={detailTx ? `${detailTx.order_id} · ${detailTx.member_email}` : ""}
        footer={
          <div className="flex flex-wrap gap-3 w-full">
            <button
              type="button"
              onClick={() => setDetailTxId(null)}
              className="flex-1 px-5 py-2.5 text-xs font-bold text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-full transition-all cursor-pointer"
            >
              Tutup
            </button>
            {detailTx?.status === "pending" && detailTx.mayar_transaction_id && (
              <button
                type="button"
                onClick={() => handleCheckMayarStatus(detailTx)}
                disabled={checkingId !== null}
                className="flex-1 px-5 py-2.5 text-xs font-bold text-white bg-zinc-900 hover:bg-[#bc151b] dark:bg-white dark:text-zinc-900 dark:hover:bg-[#bc151b] dark:hover:text-white rounded-full transition-all cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingId === detailTx.id ? "animate-spin" : ""}`} />
                {checkingId === detailTx.id ? "Mengecek ke Mayar..." : "Cek Status Mayar"}
              </button>
            )}
            {detailTx?.payment_link && (
              <a
                href={detailTx.payment_link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 px-5 py-2.5 text-xs font-bold text-white bg-[#bc151b] hover:opacity-90 rounded-full transition-all inline-flex items-center justify-center gap-2"
              >
                Buka Invoice Mayar
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        }
      >
        {detailTx && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            {/* 1. Timeline Waktu Pendaftaran & Pembayaran */}
            <ModalSection title="Timeline Proses" titleColor="text-text-primary">
              <div className="space-y-2.5 font-mono text-[11px]">
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-400 font-sans">Akun Terdaftar:</span>
                  <span className="font-semibold text-right">{formatDateTime(detailTx.member_registered_at)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-400 font-sans">Order Dibuat:</span>
                  <span className="font-semibold text-right">{formatDateTime(detailTx.created_at)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-400 font-sans">Batas Expired QRIS:</span>
                  <span className="font-semibold text-right">{formatDateTime(detailTx.expired_at)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-400 font-sans">Terakhir Cek Mayar:</span>
                  <span className="font-semibold text-right">{formatDateTime(detailTx.last_checked_at)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-400 font-sans">Waktu Lunas:</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 text-right">
                    {formatDateTime(detailTx.paid_at)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-400 font-sans">Settlement Selesai:</span>
                  <span className="font-semibold text-right">
                    {formatDateTime(detailTx.delivery?.completed_at)}
                  </span>
                </div>
              </div>
            </ModalSection>

            {/* 2. Status Member & Delivery */}
            <ModalSection title="Status Member & Delivery" titleColor="text-emerald-700 dark:text-emerald-400">
              <div className="space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-zinc-400">Status Transaksi:</span>
                  {renderStatusBadge(detailTx.status)}
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Status Member:</span>
                  <span className="font-bold uppercase">
                    {detailTx.member_payment_status} ({detailTx.member_tier})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Username / WA:</span>
                  <span className="font-mono font-semibold">
                    @{detailTx.member_username || "-"} · {detailTx.member_whatsapp || "-"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Sumber Pelunasan:</span>
                  <span className="font-mono font-bold uppercase">
                    {String(detailTx.metadata?.settled_by || detailTx.delivery?.source || "-")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Status Delivery (T-34):</span>
                  <span className="font-mono font-bold uppercase">
                    {detailTx.delivery
                      ? `${detailTx.delivery.status} (${detailTx.delivery.attempt_count}x)`
                      : "Belum ada"}
                  </span>
                </div>
                {detailTx.delivery?.last_error && (
                  <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-[11px] text-red-700 dark:text-red-300 flex items-start gap-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{detailTx.delivery.last_error}</span>
                  </div>
                )}
              </div>
            </ModalSection>

            {/* 3. Data Invoice Mayar & Rincian Nominal */}
            <ModalSection title="Data Invoice Mayar & Rincian Nominal" titleColor="text-[#bc151b]" className="md:col-span-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-zinc-400">Mayar Invoice ID:</span>
                  {detailTx.mayar_invoice_id ? (
                    <button
                      type="button"
                      onClick={() => handleCopy("inv", detailTx.mayar_invoice_id!)}
                      className="inline-flex items-center gap-1 font-mono font-bold text-text-primary hover:text-[#bc151b] cursor-pointer truncate max-w-[180px]"
                      title={detailTx.mayar_invoice_id}
                    >
                      <span className="truncate">{detailTx.mayar_invoice_id}</span>
                      {copiedKey === "inv" ? <Check className="w-3 h-3 shrink-0" /> : <Copy className="w-3 h-3 shrink-0" />}
                    </button>
                  ) : (
                    <span className="font-mono">-</span>
                  )}
                </div>

                <div className="flex justify-between items-center gap-2">
                  <span className="text-zinc-400">Mayar Transaction ID:</span>
                  {detailTx.mayar_transaction_id ? (
                    <button
                      type="button"
                      onClick={() => handleCopy("tx", detailTx.mayar_transaction_id!)}
                      className="inline-flex items-center gap-1 font-mono font-bold text-text-primary hover:text-[#bc151b] cursor-pointer truncate max-w-[180px]"
                      title={detailTx.mayar_transaction_id}
                    >
                      <span className="truncate">{detailTx.mayar_transaction_id}</span>
                      {copiedKey === "tx" ? <Check className="w-3 h-3 shrink-0" /> : <Copy className="w-3 h-3 shrink-0" />}
                    </button>
                  ) : (
                    <span className="font-mono">-</span>
                  )}
                </div>

                <div className="flex justify-between">
                  <span className="text-zinc-400">Paket:</span>
                  <span className="font-bold">{detailTx.package_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Metode Bayar:</span>
                  <span className="font-bold">{detailTx.payment_method}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Harga Paket:</span>
                  <span className="font-mono">{formatCurrency(detailTx.gross_amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Diskon Voucher:</span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400">
                    - {formatCurrency(detailTx.discount_amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Biaya Layanan QRIS (0,7%):</span>
                  <span className="font-mono">+ {formatCurrency(detailTx.payment_fee)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Referral / Komisi:</span>
                  <span className="font-mono">
                    {detailTx.referral_code
                      ? `${detailTx.referral_code} (${formatCurrency(detailTx.commission_earned)})`
                      : "-"}
                  </span>
                </div>
                {detailTx.unique_code > 0 && (
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Kode Unik (Riwayat Lama):</span>
                    <span className="font-mono">{detailTx.unique_code}</span>
                  </div>
                )}
              </div>

              <div className="flex justify-between items-center pt-3 mt-3 border-t border-border-default">
                <span className="font-bold text-text-secondary uppercase tracking-wider">Total Pembayaran</span>
                <span className="font-extrabold text-base font-mono text-[#bc151b]">
                  {formatCurrency(detailTx.final_amount)}
                </span>
              </div>
            </ModalSection>
          </div>
        )}
      </Modal>
    </div>
  );
}
