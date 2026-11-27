"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
  MessageSquare,
  Search,
  X,
  RotateCcw,
  Trash2,
  ExternalLink,
  User,
  UserX,
  Calendar,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import AdminPagination from "@/components/admin/AdminPagination";
import { DeleteConfirmDialog } from "@/components/ui/DeleteConfirmDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";
import { deleteFeedbackAction, getFeedbacksAction } from "@/lib/actions/feedback-actions";

export interface FeedbackItem {
  id: string;
  is_anonymous: boolean;
  sender_name: string;
  kritik: string | null;
  saran: string | null;
  ide: string | null;
  created_at: string;
}

type FilterType = "all" | "anonymous" | "named" | "kritik" | "saran" | "ide";

interface FeedbackClientProps {
  initialFeedbacks: FeedbackItem[];
  paginationLimit?: number;
  feedbackFormUrl?: string;
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTime(dateStr: string) {
  const d = new Date(dateStr);
  return (
    d.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    }) + " WIB"
  );
}

function truncateWords(text: string | null, maxWords = 10): string {
  if (!text) return "";
  const words = text.trim().split(/\s+/);
  if (words.length <= maxWords) return text.trim();
  return `${words.slice(0, maxWords).join(" ")}...`;
}

export default function FeedbackClient({
  initialFeedbacks,
  paginationLimit = 10,
  feedbackFormUrl = "/form/feedback",
}: FeedbackClientProps) {
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>(initialFeedbacks);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [detailTarget, setDetailTarget] = useState<FeedbackItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FeedbackItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const limit = paginationLimit && paginationLimit > 0 ? paginationLimit : 10;

  const fetchLatestFeedbacks = useCallback(async (showSpinner = false) => {
    if (showSpinner) setIsRefreshing(true);
    try {
      const res = await getFeedbacksAction();
      if (res.success && res.data) {
        setFeedbacks(res.data);
      }
    } catch (err) {
      console.error("Auto-load feedback error:", err);
    } finally {
      if (showSpinner) setIsRefreshing(false);
    }
  }, []);

  // Auto-load: Supabase Realtime + polling tiap 10 detik saat tab aktif + saat window focus
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("admin-feedbacks-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "feedbacks" },
        () => {
          void fetchLatestFeedbacks(false);
        }
      )
      .subscribe();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchLatestFeedbacks(false);
      }
    }, 10000);

    const handleFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        void fetchLatestFeedbacks(false);
      }
    };

    window.addEventListener("focus", handleFocusOrVisible);
    document.addEventListener("visibilitychange", handleFocusOrVisible);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleFocusOrVisible);
      document.removeEventListener("visibilitychange", handleFocusOrVisible);
      void supabase.removeChannel(channel);
    };
  }, [fetchLatestFeedbacks]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleFilterChange = (nextFilter: FilterType) => {
    setFilter(nextFilter);
    setCurrentPage(1);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    setDeletingId(targetId);

    try {
      const res = await deleteFeedbackAction(targetId);
      if (res.success) {
        setFeedbacks((prev) => prev.filter((item) => item.id !== targetId));
        if (detailTarget?.id === targetId) setDetailTarget(null);
        toast.success("Feedback berhasil dihapus.");
      } else {
        toast.error(res.error || "Gagal menghapus feedback.");
      }
    } catch {
      toast.error("Terjadi kesalahan saat menghapus feedback.");
    } finally {
      setDeletingId(null);
      setDeleteTarget(null);
    }
  };

  const counts = useMemo(() => {
    return {
      all: feedbacks.length,
      anonymous: feedbacks.filter((f) => f.is_anonymous).length,
      named: feedbacks.filter((f) => !f.is_anonymous).length,
      kritik: feedbacks.filter((f) => Boolean(f.kritik?.trim())).length,
      saran: feedbacks.filter((f) => Boolean(f.saran?.trim())).length,
      ide: feedbacks.filter((f) => Boolean(f.ide?.trim())).length,
    };
  }, [feedbacks]);

  const filteredFeedbacks = useMemo(() => {
    const query = search.trim().toLowerCase();

    return feedbacks.filter((f) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "anonymous" && f.is_anonymous) ||
        (filter === "named" && !f.is_anonymous) ||
        (filter === "kritik" && Boolean(f.kritik?.trim())) ||
        (filter === "saran" && Boolean(f.saran?.trim())) ||
        (filter === "ide" && Boolean(f.ide?.trim()));

      if (!matchesFilter) return false;
      if (!query) return true;

      return (
        f.sender_name.toLowerCase().includes(query) ||
        (f.kritik || "").toLowerCase().includes(query) ||
        (f.saran || "").toLowerCase().includes(query) ||
        (f.ide || "").toLowerCase().includes(query) ||
        formatDate(f.created_at).toLowerCase().includes(query)
      );
    });
  }, [feedbacks, search, filter]);

  const totalPages = Math.max(1, Math.ceil(filteredFeedbacks.length / limit));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * limit;
  const endIndex = Math.min(filteredFeedbacks.length, startIndex + limit);
  const paginatedFeedbacks = useMemo(
    () => filteredFeedbacks.slice(startIndex, endIndex),
    [filteredFeedbacks, startIndex, endIndex]
  );

  return (
    <div className="space-y-6 pb-28 md:pb-12 text-zinc-800 dark:text-zinc-200">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-default/60 pb-4">
        <div>
          <span className="text-[9px] uppercase tracking-[0.25em] font-bold text-text-muted">
            [ KOMUNITAS ]
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary mt-0.5">
            Feedback — Kritik, Saran &amp; Ide
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Daftar masukan dari member dan pengunjung melalui halaman formulir feedback.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Quick Search */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Cari nama, isi, tanggal..."
              className="w-full h-9 pl-9 pr-8 text-xs rounded-full bg-bg-well/70 border border-border-default focus:border-text-primary focus:outline-none transition-all placeholder:text-text-muted"
            />
            {search && (
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <a
            href={feedbackFormUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-bold text-text-primary bg-bg-well hover:bg-zinc-200/80 dark:hover:bg-zinc-800 border border-border-default transition-all cursor-pointer shrink-0"
            title="Buka halaman form feedback"
          >
            <ExternalLink size={13} />
            <span>Buka Form</span>
          </a>

          <button
            type="button"
            disabled={isRefreshing}
            onClick={() => void fetchLatestFeedbacks(true)}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-bold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 transition-all shadow-xs cursor-pointer shrink-0 disabled:opacity-60"
            title="Muat Ulang Data"
          >
            <RotateCcw size={13} className={`stroke-[2.5] ${isRefreshing ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Summary & Filter Pills */}
      <div className="p-1.5 bg-zinc-100/90 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-white/10 rounded-2xl overflow-x-auto no-scrollbar scroll-smooth flex items-center gap-1.5 shadow-2xs">
        {(
          [
            { key: "all", label: "Semua", count: counts.all },
            { key: "anonymous", label: "Anonymous", count: counts.anonymous },
            { key: "named", label: "Dengan Nama", count: counts.named },
            { key: "kritik", label: "Ada Kritik", count: counts.kritik },
            { key: "saran", label: "Ada Saran", count: counts.saran },
            { key: "ide", label: "Ada Ide", count: counts.ide },
          ] as { key: FilterType; label: string; count: number }[]
        ).map((pill) => {
          const isActive = filter === pill.key;
          return (
            <button
              key={pill.key}
              type="button"
              onClick={() => handleFilterChange(pill.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 inline-flex items-center gap-2 transition-all cursor-pointer select-none ${
                isActive
                  ? "bg-white dark:bg-zinc-800 text-text-primary shadow-xs border border-border-default/60"
                  : "text-text-secondary hover:text-text-primary hover:bg-white/50 dark:hover:bg-zinc-800/50"
              }`}
            >
              <span>{pill.label}</span>
              <span className="px-2 py-0.5 rounded-full bg-zinc-200/80 dark:bg-zinc-950 text-[10px] font-extrabold font-mono">
                {pill.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* 1. DESKTOP TABLE VIEW */}
      <div className="hidden md:block bg-bg-card border border-border-default/70 rounded-3xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border-default/60 bg-bg-well/40 text-[10px] uppercase tracking-wider font-bold text-text-muted">
                <th className="py-3.5 px-4 whitespace-nowrap w-44">Pengirim</th>
                <th className="py-3.5 px-4">Kritik</th>
                <th className="py-3.5 px-4">Saran</th>
                <th className="py-3.5 px-4">Ide</th>
                <th className="py-3.5 px-4 whitespace-nowrap w-36 text-right">Tanggal</th>
                <th className="py-3.5 px-3 text-center whitespace-nowrap w-24">Aksi</th>
              </tr>
            </thead>
            <tbody className="text-xs">
              {paginatedFeedbacks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-text-muted">
                    <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-35" />
                    <p className="text-xs font-medium">
                      {search || filter !== "all"
                        ? "Tidak ada feedback yang cocok dengan pencarian atau filter."
                        : "Belum ada data feedback yang masuk."}
                    </p>
                  </td>
                </tr>
              ) : (
                paginatedFeedbacks.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-border-default/40 last:border-b-0 hover:bg-bg-well/30 transition-colors align-top"
                  >
                    {/* Pengirim */}
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-text-primary block truncate max-w-[160px]">
                        {item.sender_name}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${
                          item.is_anonymous
                            ? "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20"
                            : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                        }`}
                      >
                        {item.is_anonymous ? <UserX size={10} /> : <User size={10} />}
                        {item.is_anonymous ? "Anonymous" : "Named"}
                      </span>
                    </td>

                    {/* Kritik (max 10 kata) */}
                    <td className="py-3.5 px-4 max-w-[220px]">
                      {item.kritik ? (
                        <p className="text-xs text-text-primary leading-relaxed">
                          {truncateWords(item.kritik, 10)}
                        </p>
                      ) : (
                        <span className="text-text-muted italic text-[11px]">—</span>
                      )}
                    </td>

                    {/* Saran (max 10 kata) */}
                    <td className="py-3.5 px-4 max-w-[220px]">
                      {item.saran ? (
                        <p className="text-xs text-text-primary leading-relaxed">
                          {truncateWords(item.saran, 10)}
                        </p>
                      ) : (
                        <span className="text-text-muted italic text-[11px]">—</span>
                      )}
                    </td>

                    {/* Ide (max 10 kata) */}
                    <td className="py-3.5 px-4 max-w-[220px]">
                      {item.ide ? (
                        <p className="text-xs text-text-primary leading-relaxed">
                          {truncateWords(item.ide, 10)}
                        </p>
                      ) : (
                        <span className="text-text-muted italic text-[11px]">—</span>
                      )}
                    </td>

                    {/* Tanggal (paling kanan sebelum aksi) */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <span className="font-mono font-bold text-[11px] text-text-primary block">
                        {formatDate(item.created_at)}
                      </span>
                      <span className="font-mono text-[10px] text-text-muted block mt-0.5">
                        {formatTime(item.created_at)}
                      </span>
                    </td>

                    {/* Aksi: Detail (Eye) & Delete */}
                    <td className="py-3.5 px-3 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailTarget(item)}
                          className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-well transition-colors cursor-pointer"
                          title="Lihat detail feedback"
                          aria-label="Lihat detail feedback"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === item.id}
                          onClick={() => setDeleteTarget(item)}
                          className="p-1.5 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-500/10 transition-colors cursor-pointer disabled:opacity-40"
                          title="Hapus feedback"
                          aria-label="Hapus feedback"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. MOBILE CARD VIEW */}
      <div className="md:hidden space-y-3.5">
        {paginatedFeedbacks.length === 0 ? (
          <div className="bg-bg-card border border-border-default/70 rounded-3xl p-8 text-center text-text-muted shadow-xs">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-xs font-medium">
              {search || filter !== "all"
                ? "Tidak ada feedback yang cocok."
                : "Belum ada data feedback yang masuk."}
            </p>
          </div>
        ) : (
          paginatedFeedbacks.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-[#121212] border border-border-default/70 rounded-3xl p-4 sm:p-5 shadow-xs space-y-3"
            >
              {/* Top Row: Sender + Date + Detail & Delete */}
              <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-border-default/40">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-text-primary">
                      {item.sender_name}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${
                        item.is_anonymous
                          ? "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20"
                          : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                      }`}
                    >
                      {item.is_anonymous ? "Anonymous" : "Named"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[10px] font-mono text-text-muted">
                    <Calendar size={11} />
                    <span>
                      {formatDate(item.created_at)} • {formatTime(item.created_at)}
                    </span>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setDetailTarget(item)}
                    className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-well transition-colors cursor-pointer"
                    aria-label="Lihat detail feedback"
                  >
                    <Eye size={15} />
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === item.id}
                    onClick={() => setDeleteTarget(item)}
                    className="p-1.5 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-500/10 transition-colors cursor-pointer disabled:opacity-40"
                    aria-label="Hapus feedback"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {/* Content Preview (max 10 kata) */}
              <div className="space-y-2 text-xs">
                {item.kritik && (
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                      Kritik
                    </span>
                    <p className="text-text-primary leading-relaxed">
                      {truncateWords(item.kritik, 10)}
                    </p>
                  </div>
                )}
                {item.saran && (
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                      Saran
                    </span>
                    <p className="text-text-primary leading-relaxed">
                      {truncateWords(item.saran, 10)}
                    </p>
                  </div>
                )}
                {item.ide && (
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                      Ide
                    </span>
                    <p className="text-text-primary leading-relaxed">
                      {truncateWords(item.ide, 10)}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      <AdminPagination
        currentPage={safePage}
        totalPages={totalPages}
        totalItems={filteredFeedbacks.length}
        startIndex={startIndex}
        endIndex={endIndex}
        limit={limit}
        itemLabel="feedback"
        onPageChange={setCurrentPage}
      />

      {/* Detail Feedback Modal */}
      <Dialog
        open={Boolean(detailTarget)}
        onOpenChange={(open) => {
          if (!open) setDetailTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-lg bg-white dark:bg-[#121212] border-t sm:border border-zinc-200 dark:border-zinc-800 px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:p-7 rounded-t-[24px] rounded-b-none sm:rounded-2xl">
          <DialogHeader className="pb-4 border-b border-zinc-200/80 dark:border-zinc-800/80 space-y-1.5">
            <DialogTitle className="text-base font-bold text-zinc-900 dark:text-white pr-6">
              Detail Feedback
            </DialogTitle>
            {detailTarget && (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  {detailTarget.sender_name}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${
                    detailTarget.is_anonymous
                      ? "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20"
                      : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                  }`}
                >
                  {detailTarget.is_anonymous ? <UserX size={10} /> : <User size={10} />}
                  {detailTarget.is_anonymous ? "Anonymous" : "Named"}
                </span>
                <span className="text-zinc-300 dark:text-zinc-700">•</span>
                <span className="font-mono text-[11px]">
                  {formatDate(detailTarget.created_at)}, {formatTime(detailTarget.created_at)}
                </span>
              </div>
            )}
          </DialogHeader>

          {detailTarget && (
            <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80 max-h-[68vh] overflow-y-auto pr-1">
              {/* Kritik */}
              <div className="py-4 first:pt-2 space-y-1.5">
                <h3 className="text-xs font-bold text-zinc-900 dark:text-white">
                  Kritik
                </h3>
                {detailTarget.kritik ? (
                  <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                    {detailTarget.kritik}
                  </p>
                ) : (
                  <p className="text-xs italic text-zinc-400 dark:text-zinc-500">
                    Tidak diisi.
                  </p>
                )}
              </div>

              {/* Saran */}
              <div className="py-4 space-y-1.5">
                <h3 className="text-xs font-bold text-zinc-900 dark:text-white">
                  Saran
                </h3>
                {detailTarget.saran ? (
                  <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                    {detailTarget.saran}
                  </p>
                ) : (
                  <p className="text-xs italic text-zinc-400 dark:text-zinc-500">
                    Tidak diisi.
                  </p>
                )}
              </div>

              {/* Ide */}
              <div className="py-4 last:pb-1 space-y-1.5">
                <h3 className="text-xs font-bold text-zinc-900 dark:text-white">
                  Ide
                </h3>
                {detailTarget.ide ? (
                  <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                    {detailTarget.ide}
                  </p>
                ) : (
                  <p className="text-xs italic text-zinc-400 dark:text-zinc-500">
                    Tidak diisi.
                  </p>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Hapus Feedback?"
        description={
          deleteTarget
            ? `Apakah kamu yakin ingin menghapus feedback dari "${deleteTarget.sender_name}" (${formatDate(deleteTarget.created_at)})? Tindakan ini tidak dapat dibatalkan.`
            : ""
        }
        onConfirm={handleConfirmDelete}
        confirmLabel="Hapus Feedback"
      />
    </div>
  );
}
