"use client";

import React, { useEffect, useState, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Clock,
  CheckCircle2,
  Search,
  ExternalLink,
  RefreshCw,
  Loader2,
  Eye,
  Gift,
  Copy,
  Check,
  AlertCircle,
  XCircle,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  checkMayarStatusAdminAction,
  cleanupExpiredMayarRegistrationsAction,
  deleteTransactionAdminAction,
} from "@/lib/actions/checkout-actions";
import { isTxPastExpiry } from "@/lib/payments/registration-expiry";
import { Modal, ModalSection } from "@/components/ui/Modal";
import { DeleteConfirmDialog } from "@/components/ui/DeleteConfirmDialog";
import AdminPagination from "@/components/admin/AdminPagination";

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
  estimated_commission: number | null;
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
  whatsapp_notification_status: "queued" | "failed" | "not_configured" | null;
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
  paginationLimit?: number;
  selectedOrder: string;
}

const adminNotificationLabels = {
  queued: "Masuk antrean Fonnte",
  failed: "Gagal dikirim ke Fonnte",
  not_configured: "Fonnte belum dikonfigurasi",
};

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

const formatDateShort = (dateStr: string | null | undefined) => {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTimeShort = (dateStr: string | null | undefined) => {
  if (!dateStr) return "";
  return (
    new Date(dateStr).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    }) + " WIB"
  );
};

export default function PaymentClient({
  initialTransactions,
  paginationLimit = 10,
  selectedOrder,
}: PaymentClientProps) {
  const router = useRouter();
  const [transactions, setTransactions] = useState<AdminPaymentTransaction[]>(initialTransactions);
  const [activeTab, setActiveTab] = useState<"pending" | "all">(selectedOrder ? "all" : "pending");
  const [search, setSearch] = useState(selectedOrder);
  const [currentPage, setCurrentPage] = useState(1);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [detailTxId, setDetailTxId] = useState(() =>
    initialTransactions.find((tx) => tx.order_id === selectedOrder)?.id ?? null,
  );
  const [deleteTarget, setDeleteTarget] = useState<AdminPaymentTransaction | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isRefreshing, startRefresh] = useTransition();

  // Sync state if initialTransactions updates after router.refresh()
  const [prevInitial, setPrevInitial] = useState(initialTransactions);
  if (initialTransactions !== prevInitial) {
    setPrevInitial(initialTransactions);
    setTransactions(initialTransactions);
  }

  useEffect(() => {
    let running = false;
    const cleanup = async () => {
      const hasExpiredPayment = initialTransactions.some(
        (tx) =>
          tx.order_id.startsWith("PK-AKAD-") &&
          (tx.status === "pending" || tx.status === "expired") &&
          !tx.paid_at &&
          tx.final_amount > 0 &&
          (tx.mayar_transaction_id ||
            (tx.payment_method === "QRIS (Mayar)" && !tx.mayar_invoice_id)) &&
          isTxPastExpiry(tx),
      );
      if (running || !hasExpiredPayment) return;

      running = true;
      try {
        await cleanupExpiredMayarRegistrationsAction();
      } catch (err) {
        console.error("[admin/payment] Gagal membersihkan transaksi kedaluwarsa:", err);
      } finally {
        running = false;
      }
    };

    void cleanup();
    const timer = window.setInterval(cleanup, 60_000);
    return () => window.clearInterval(timer);
  }, [initialTransactions]);

  const limit = paginationLimit && paginationLimit > 0 ? paginationLimit : 10;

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

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    setDeletingId(targetId);
    try {
      const res = await deleteTransactionAdminAction(targetId);
      if (res.success) {
        setTransactions((prev) => prev.filter((item) => item.id !== targetId));
        if (detailTxId === targetId) setDetailTxId(null);
        toast.success("Transaksi berhasil dihapus.");
        router.refresh();
      } else {
        toast.error(res.error || "Gagal menghapus transaksi.");
      }
    } catch {
      toast.error("Terjadi kesalahan saat menghapus transaksi.");
    } finally {
      setDeletingId(null);
      setDeleteTarget(null);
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
      paidCount: paidTxs.length,
    };
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      const matchesTab = activeTab === "all" || tx.status === "pending";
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

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / limit));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * limit;
  const endIndex = Math.min(filteredTransactions.length, startIndex + limit);
  const paginatedTransactions = useMemo(
    () => filteredTransactions.slice(startIndex, endIndex),
    [filteredTransactions, startIndex, endIndex],
  );

  const renderStatusBadge = (status: string) => {
    if (status === "paid") {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 whitespace-nowrap">
          <CheckCircle2 className="w-3 h-3" /> Lunas
        </span>
      );
    }
    if (status === "expired") {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 whitespace-nowrap">
          <XCircle className="w-3 h-3" /> Kedaluwarsa
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800 whitespace-nowrap">
        <Clock className="w-3 h-3" /> Pending
      </span>
    );
  };

  return (
    <div className="space-y-5 pb-28 md:pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border-default">
        <div>
          <span className="text-[9px] uppercase tracking-[0.25em] font-bold text-text-muted">
            [ DATA CENTER · MAYAR QRIS ]
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary mt-0.5">
            Payment &amp; Proses Pendaftaran
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Pelunasan berjalan otomatis via polling &amp; webhook Mayar.
          </p>
        </div>
        <button
          type="button"
          disabled={isRefreshing}
          onClick={() => {
            startRefresh(() => {
              router.refresh();
            });
            toast.success("Data pembayaran diperbarui");
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 text-xs font-bold text-white transition-colors cursor-pointer self-start sm:self-auto shrink-0 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
          {isRefreshing ? "Sedang menyegarkan..." : "Segarkan Data"}
        </button>
      </div>

      {/* Compact Capsule Summary Pills Bar (Gaya Menu Revenue) */}
      <div className="p-1.5 bg-zinc-100/90 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-white/10 rounded-2xl overflow-x-auto no-scrollbar scroll-smooth flex items-center justify-start gap-2 shadow-2xs">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-bg-well/80 border border-border-default/60 text-xs font-mono text-text-secondary shrink-0">
          <span className="text-[10px] uppercase font-bold text-text-muted">MASUK HARI INI:</span>
          <span className="font-bold text-text-primary">{formatCurrency(stats.todayRevenue)}</span>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#dcfce7]/80 dark:bg-emerald-950/40 border border-emerald-300/30 text-xs font-mono text-[#15803d] dark:text-emerald-300 shrink-0">
          <span className="text-[10px] uppercase font-bold opacity-80">MASUK BULAN INI:</span>
          <span className="font-black">{formatCurrency(stats.monthRevenue)}</span>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs font-mono text-amber-700 dark:text-amber-300 shrink-0">
          <span className="text-[10px] uppercase font-bold text-amber-600/80 dark:text-amber-400/80">MENUNGGU:</span>
          <span className="font-extrabold">{stats.pendingCount}</span>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-bg-well/80 border border-border-default/60 text-xs font-mono text-text-secondary shrink-0">
          <span className="text-[10px] uppercase font-bold text-text-muted">LUNAS:</span>
          <span className="font-bold text-text-primary">{stats.paidCount}</span>
        </div>
      </div>

      {/* Tabs & Search Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter status transaksi"
          className="inline-flex items-center p-1 rounded-full bg-zinc-100/90 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-white/10 shadow-2xs self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "pending"}
            onClick={() => {
              setActiveTab("pending");
              setCurrentPage(1);
            }}
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer select-none ${
              activeTab === "pending"
                ? "bg-white dark:bg-zinc-800 text-text-primary shadow-xs ring-1 ring-black/5 dark:ring-white/10"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            {stats.pendingCount > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
            )}
            <span>Pending</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold font-mono leading-none ${
                activeTab === "pending"
                  ? stats.pendingCount > 0
                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    : "bg-zinc-100 dark:bg-zinc-950 text-text-secondary"
                  : "bg-zinc-200/70 dark:bg-zinc-800 text-text-muted"
              }`}
            >
              {stats.pendingCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "all"}
            onClick={() => {
              setActiveTab("all");
              setCurrentPage(1);
            }}
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer select-none ${
              activeTab === "all"
                ? "bg-white dark:bg-zinc-800 text-text-primary shadow-xs ring-1 ring-black/5 dark:ring-white/10"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <span>Semua Transaksi</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold font-mono leading-none ${
                activeTab === "all"
                  ? "bg-zinc-100 dark:bg-zinc-950 text-text-primary"
                  : "bg-zinc-200/70 dark:bg-zinc-800 text-text-muted"
              }`}
            >
              {transactions.length}
            </span>
          </button>
        </div>

        <div className="relative w-full sm:w-[320px]">
          <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-text-muted">
            <Search className="w-3.5 h-3.5" />
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari order, invoice Mayar, member, referral..."
            className="bg-bg-well border border-border-default rounded-full py-2 pl-9 pr-8 text-xs w-full text-text-primary focus:outline-none focus:border-text-primary transition-colors"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCurrentPage(1);
              }}
              className="absolute inset-y-0 right-2.5 flex items-center text-text-muted hover:text-text-primary cursor-pointer"
              aria-label="Hapus pencarian"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 1. DESKTOP LIST TABLE */}
      <div className="hidden md:block bg-bg-card border border-border-default/70 rounded-3xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border-default/60 bg-bg-well/40 text-[10px] uppercase tracking-wider font-bold text-text-muted">
                <th className="py-3.5 px-4 whitespace-nowrap">Member</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Order ID</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Paket &amp; Metode</th>
                <th className="py-3.5 px-4 whitespace-nowrap text-right">Total</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                <th className="py-3.5 px-4 whitespace-nowrap text-right">Tanggal</th>
                <th className="py-3.5 px-3 text-center whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="text-xs">
              {paginatedTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-text-muted">
                    Tidak ada data transaksi yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                paginatedTransactions.map((tx) => {
                  const isUnpaid = tx.status !== "paid";
                  return (
                    <tr
                      key={tx.id}
                      className="border-b border-border-default/40 last:border-b-0 hover:bg-bg-well/30 transition-colors"
                    >
                      {/* Member */}
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-text-primary block truncate max-w-[180px]">
                          {tx.member_name}
                        </span>
                        <span className="text-[11px] text-text-muted block truncate max-w-[180px]">
                          {tx.member_email}
                        </span>
                      </td>

                      {/* Order ID */}
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-[11px] font-semibold text-text-primary block">
                          {tx.order_id}
                        </span>
                        {tx.referral_code && (
                          <span className="inline-flex items-center gap-1 mt-0.5 text-[10px] font-mono text-blue-600 dark:text-blue-400">
                            <Gift className="w-3 h-3" /> {tx.referral_code}
                          </span>
                        )}
                      </td>

                      {/* Paket & Metode */}
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-text-primary block">
                          {tx.package_name}
                        </span>
                        <span className="text-[10px] font-mono uppercase text-text-muted">
                          {tx.payment_method}
                        </span>
                      </td>

                      {/* Total */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <span className="font-mono font-extrabold text-text-primary block">
                          {formatCurrency(tx.final_amount)}
                        </span>
                        {tx.payment_fee > 0 && (
                          <span className="text-[10px] font-mono text-text-muted block">
                            Fee {formatCurrency(tx.payment_fee)}
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {renderStatusBadge(tx.status)}
                      </td>

                      {/* Tanggal */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <span className="font-mono font-semibold text-[11px] text-text-primary block">
                          {formatDateShort(tx.created_at)}
                        </span>
                        <span className="font-mono text-[10px] text-text-muted block">
                          {formatTimeShort(tx.created_at)}
                        </span>
                      </td>

                      {/* Aksi */}
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {tx.status === "pending" && tx.mayar_transaction_id && (
                            <button
                              type="button"
                              onClick={() => handleCheckMayarStatus(tx)}
                              disabled={checkingId !== null}
                              className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-well transition-colors cursor-pointer disabled:opacity-40"
                              title={checkingId === tx.id ? "Sedang mengecek..." : "Cek Status Mayar"}
                              aria-label="Cek Status Mayar"
                            >
                              <RefreshCw
                                className={`w-3.5 h-3.5 ${checkingId === tx.id ? "animate-spin" : ""}`}
                              />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setDetailTxId(tx.id)}
                            className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-well transition-colors cursor-pointer"
                            title="Detail Proses"
                            aria-label="Detail Proses"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {isUnpaid && (
                            <button
                              type="button"
                              disabled={deletingId === tx.id}
                              onClick={() => setDeleteTarget(tx)}
                              className="p-1.5 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-500/10 transition-colors cursor-pointer disabled:opacity-40"
                              title={deletingId === tx.id ? "Sedang menghapus..." : "Hapus transaksi belum dibayar"}
                              aria-label="Hapus transaksi"
                            >
                              {deletingId === tx.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-red-600" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. MOBILE VIEW: CARDS */}
      <div className="md:hidden space-y-3">
        {paginatedTransactions.length === 0 ? (
          <div className="bg-bg-card border border-border-default rounded-2xl p-8 text-center text-xs text-text-secondary">
            Tidak ada data transaksi yang cocok dengan filter saat ini.
          </div>
        ) : (
          paginatedTransactions.map((tx) => {
            const isUnpaid = tx.status !== "paid";
            return (
              <div
                key={tx.id}
                className="bg-bg-card border border-border-default rounded-2xl p-4 space-y-3 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-text-primary truncate">
                      {tx.member_name}
                    </h3>
                    <p className="text-[11px] text-text-muted truncate">{tx.member_email}</p>
                    <span className="text-[10px] font-mono text-text-muted block mt-0.5">
                      {formatDateShort(tx.created_at)} · {formatTimeShort(tx.created_at)}
                    </span>
                  </div>
                  {renderStatusBadge(tx.status)}
                </div>

                <div className="py-2 px-3 bg-bg-well border border-border-default rounded-xl flex items-center justify-between text-xs">
                  <span className="font-semibold text-text-secondary truncate pr-2">
                    {tx.package_name} · {tx.payment_method}
                  </span>
                  <span className="font-black text-text-primary font-mono shrink-0">
                    {formatCurrency(tx.final_amount)}
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-border-default/60">
                  {tx.status === "pending" && tx.mayar_transaction_id && (
                    <button
                      type="button"
                      onClick={() => handleCheckMayarStatus(tx)}
                      disabled={checkingId !== null}
                      className="flex-1 py-2 px-3 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${checkingId === tx.id ? "animate-spin" : ""}`}
                      />
                      {checkingId === tx.id ? "Sedang mengecek..." : "Cek Mayar"}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setDetailTxId(tx.id)}
                    className="flex-1 py-2 px-3 rounded-xl bg-bg-well border border-border-default text-text-primary text-[11px] font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Detail
                  </button>

                  {isUnpaid && (
                    <button
                      type="button"
                      disabled={deletingId === tx.id}
                      onClick={() => setDeleteTarget(tx)}
                      className="p-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 transition-colors cursor-pointer disabled:opacity-40"
                      title={deletingId === tx.id ? "Sedang menghapus..." : "Hapus transaksi"}
                      aria-label="Hapus transaksi"
                    >
                      {deletingId === tx.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      <AdminPagination
        currentPage={safePage}
        totalPages={totalPages}
        totalItems={filteredTransactions.length}
        startIndex={startIndex}
        endIndex={endIndex}
        limit={limit}
        itemLabel="transaksi"
        onPageChange={setCurrentPage}
      />

      {/* DETAIL PROSES PENDAFTARAN & PEMBAYARAN MODAL (VERTICAL & RAPI) */}
      <Modal
        isOpen={!!detailTx}
        onClose={() => setDetailTxId(null)}
        maxWidth="max-w-lg"
        icon={(detailTx?.member_name || "P")[0].toUpperCase()}
        title={detailTx?.member_name || "Detail Pembayaran"}
        subtitle={detailTx ? `${detailTx.order_id} · ${detailTx.member_email}` : ""}
        footer={
          <div className="flex flex-wrap items-center gap-2 w-full">
            <button
              type="button"
              onClick={() => setDetailTxId(null)}
              className="flex-1 min-w-[96px] min-h-11 px-3 py-2.5 text-xs font-bold text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-full transition-all cursor-pointer"
            >
              Tutup
            </button>
            {detailTx && (
              <button
                type="button"
                disabled={deletingId === detailTx.id}
                onClick={() => setDeleteTarget(detailTx)}
                className="flex-1 min-w-[110px] min-h-11 px-3 py-2.5 text-xs font-bold text-red-600 dark:text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-full transition-all cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
              >
                {deletingId === detailTx.id ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    Sedang menghapus...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    Hapus Data
                  </>
                )}
              </button>
            )}
            {detailTx?.status === "pending" && detailTx.mayar_transaction_id && (
              <button
                type="button"
                onClick={() => handleCheckMayarStatus(detailTx)}
                disabled={checkingId !== null}
                className="flex-1 min-w-[120px] min-h-11 px-3 py-2.5 text-center text-xs font-bold text-white bg-zinc-900 hover:bg-[#bc151b] dark:bg-white dark:text-zinc-900 dark:hover:bg-[#bc151b] dark:hover:text-white rounded-full transition-all cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${checkingId === detailTx.id ? "animate-spin" : ""}`} />
                {checkingId === detailTx.id ? "Sedang mengecek..." : "Cek Mayar"}
              </button>
            )}
            {detailTx?.payment_link && (
              <a
                href={detailTx.payment_link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[130px] min-h-11 px-3 py-2.5 text-center text-xs font-bold text-white bg-[#bc151b] hover:opacity-90 rounded-full transition-all inline-flex items-center justify-center gap-1.5"
              >
                Invoice Mayar
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            )}
          </div>
        }
      >
        {detailTx && (
          <div className="space-y-4 text-xs">
            {/* 1. Status Member & Delivery */}
            <ModalSection title="Status Member & Delivery" titleColor="text-emerald-700 dark:text-emerald-400">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 shrink-0">Status Transaksi</span>
                  {renderStatusBadge(detailTx.status)}
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 shrink-0">Status Member</span>
                  <span className="font-bold uppercase text-right">
                    {detailTx.member_payment_status} ({detailTx.member_tier})
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 shrink-0">Username</span>
                  <span className="font-mono font-semibold text-right">
                    @{detailTx.member_username || "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 shrink-0">No. WhatsApp</span>
                  <span className="font-mono font-semibold text-right">
                    {detailTx.member_whatsapp || "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 shrink-0">Sumber Pelunasan</span>
                  <span className="font-mono font-bold uppercase text-right">
                    {String(detailTx.metadata?.settled_by || detailTx.delivery?.source || "-")}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 shrink-0">Status Delivery</span>
                  <span className="font-mono font-bold uppercase text-right">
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

            {detailTx.status === "paid" && (
              <ModalSection title="Notifikasi Grup WhatsApp Admin" titleColor="text-emerald-700 dark:text-emerald-400">
                <p className="text-text-secondary">
                  {detailTx.whatsapp_notification_status
                    ? adminNotificationLabels[detailTx.whatsapp_notification_status]
                    : "Belum tercatat"}
                </p>
              </ModalSection>
            )}

            {/* 2. Data Invoice Mayar & Rincian Nominal */}
            <ModalSection title="Data Invoice & Rincian Nominal" titleColor="text-[#bc151b]">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 shrink-0">Mayar Invoice ID</span>
                  {detailTx.mayar_invoice_id ? (
                    <button
                      type="button"
                      onClick={() => handleCopy("inv", detailTx.mayar_invoice_id!)}
                      className="inline-flex items-center gap-1 font-mono font-bold text-text-primary hover:text-[#bc151b] cursor-pointer truncate max-w-[210px]"
                      title={detailTx.mayar_invoice_id}
                    >
                      <span className="truncate">{detailTx.mayar_invoice_id}</span>
                      {copiedKey === "inv" ? <Check className="w-3 h-3 shrink-0" /> : <Copy className="w-3 h-3 shrink-0" />}
                    </button>
                  ) : (
                    <span className="font-mono">-</span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 shrink-0">Mayar Transaction ID</span>
                  {detailTx.mayar_transaction_id ? (
                    <button
                      type="button"
                      onClick={() => handleCopy("tx", detailTx.mayar_transaction_id!)}
                      className="inline-flex items-center gap-1 font-mono font-bold text-text-primary hover:text-[#bc151b] cursor-pointer truncate max-w-[210px]"
                      title={detailTx.mayar_transaction_id}
                    >
                      <span className="truncate">{detailTx.mayar_transaction_id}</span>
                      {copiedKey === "tx" ? <Check className="w-3 h-3 shrink-0" /> : <Copy className="w-3 h-3 shrink-0" />}
                    </button>
                  ) : (
                    <span className="font-mono">-</span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 shrink-0">Paket</span>
                  <span className="font-bold text-right">{detailTx.package_name}</span>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 shrink-0">Metode Bayar</span>
                  <span className="font-bold text-right">{detailTx.payment_method}</span>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 shrink-0">Harga Paket</span>
                  <span className="font-mono text-right">{formatCurrency(detailTx.gross_amount)}</span>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 shrink-0">Diskon Voucher</span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400 text-right">
                    - {formatCurrency(detailTx.discount_amount)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 shrink-0">Biaya Layanan</span>
                  <span className="font-mono text-right">+ {formatCurrency(detailTx.payment_fee)}</span>
                </div>

                {(detailTx.referral_code || detailTx.referred_by_id) && (
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-zinc-500 dark:text-zinc-400">Komisi Referral</p>
                      {detailTx.referral_code && <p className="mt-1 break-all font-mono">{detailTx.referral_code}</p>}
                    </div>
                    <div className="shrink-0 text-right">
                      {detailTx.status === "paid" || detailTx.estimated_commission !== null ? (
                        <>
                          <p className="font-mono font-bold">{formatCurrency(
                            detailTx.status === "paid" ? detailTx.commission_earned : detailTx.estimated_commission ?? 0,
                          )}</p>
                          <p className="mt-1 text-text-secondary">
                            {detailTx.status === "paid" ? "Tercatat" : "Estimasi saat lunas"}
                          </p>
                        </>
                      ) : (
                        <p className="text-text-secondary">Tidak dibukukan</p>
                      )}
                    </div>
                  </div>
                )}

                {detailTx.unique_code > 0 && (
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-zinc-500 dark:text-zinc-400 shrink-0">Kode Unik (Lama)</span>
                    <span className="font-mono text-right">{detailTx.unique_code}</span>
                  </div>
                )}

                <div className="flex justify-between items-center pt-3 mt-2 border-t border-border-default">
                  <span className="font-bold text-text-secondary uppercase tracking-wider">Total Pembayaran</span>
                  <span className="font-extrabold text-base font-mono text-[#bc151b]">
                    {formatCurrency(detailTx.final_amount)}
                  </span>
                </div>
              </div>
            </ModalSection>

            {/* 3. Timeline Proses */}
            <ModalSection title="Timeline Proses" titleColor="text-text-primary">
              <div className="space-y-2.5 font-mono text-[11px]">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 font-sans shrink-0">Akun Terdaftar</span>
                  <span className="font-semibold text-right">{formatDateTime(detailTx.member_registered_at)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 font-sans shrink-0">Order Dibuat</span>
                  <span className="font-semibold text-right">{formatDateTime(detailTx.created_at)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 font-sans shrink-0">Batas Expired QRIS</span>
                  <span className="font-semibold text-right">{formatDateTime(detailTx.expired_at)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 font-sans shrink-0">Terakhir Cek Mayar</span>
                  <span className="font-semibold text-right">{formatDateTime(detailTx.last_checked_at)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 font-sans shrink-0">Waktu Lunas</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 text-right">
                    {formatDateTime(detailTx.paid_at)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400 font-sans shrink-0">Settlement Selesai</span>
                  <span className="font-semibold text-right">
                    {formatDateTime(detailTx.delivery?.completed_at)}
                  </span>
                </div>
              </div>
            </ModalSection>
          </div>
        )}
      </Modal>

      {/* Delete Transaction Confirmation Dialog */}
      <DeleteConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && deletingId === null) setDeleteTarget(null);
        }}
        title={
          deleteTarget?.status === "paid"
            ? "Hapus Data Transaksi Lunas?"
            : "Hapus Transaksi Belum Dibayar?"
        }
        description={
          deleteTarget
            ? deleteTarget.status === "paid"
              ? `Transaksi "${deleteTarget.order_id}" atas nama "${deleteTarget.member_name}" berstatus LUNAS. Menghapus data ini akan menghapus riwayat transaksi dari daftar pembayaran tanpa menghapus akun member. Lanjutkan?`
              : `Apakah kamu yakin ingin menghapus transaksi atas nama "${deleteTarget.member_name}"?`
            : ""
        }
        onConfirm={handleConfirmDelete}
        confirmLabel="Hapus Data"
        loadingLabel="Sedang menghapus..."
        isLoading={deletingId !== null}
      />
    </div>
  );
}
