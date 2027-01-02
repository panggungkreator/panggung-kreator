"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { X, Search, Users, ExternalLink, Phone } from "lucide-react";

export interface WorkshopParticipantPreview {
  id: string;
  full_name: string;
  email: string;
  whatsapp: string;
  ticket_name: string;
  status: string;
  order_status: string | null;
  total_amount: number;
}

export interface WorkshopParticipantsModalTarget {
  id: string;
  title: string;
  capacity: number;
  unlimited_quota: boolean;
  participants: WorkshopParticipantPreview[];
}

const REG_STATUS_BADGE: Record<string, { label: string; className: string }> = {
  confirmed: {
    label: "Terkonfirmasi",
    className: "bg-emerald-600 text-white",
  },
  pending: {
    label: "Menunggu",
    className: "bg-[#E8C025] text-zinc-950",
  },
  cancelled: {
    label: "Dibatalkan",
    className: "bg-red-600 text-white",
  },
  expired: {
    label: "Kedaluwarsa",
    className: "bg-zinc-600 text-white",
  },
};

function toWaHref(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return null;
  const intl = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62")
      ? digits
      : `62${digits}`;
  return `https://wa.me/${intl}`;
}

export function WorkshopParticipantsModal({
  target,
  onClose,
}: {
  target: WorkshopParticipantsModalTarget | null;
  onClose: () => void;
}) {
  const [rendered, setRendered] =
    useState<WorkshopParticipantsModalTarget | null>(target);
  const [visible, setVisible] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "confirmed" | "pending">("all");

  useEffect(() => {
    if (target) {
      setRendered(target);
      setSearch("");
      setStatusFilter("all");
      setVisible(false);
    } else {
      setVisible(false);
      const timer = setTimeout(() => setRendered(null), 300);
      return () => clearTimeout(timer);
    }
  }, [target]);

  useEffect(() => {
    if (!target || !rendered) return;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setVisible(true));
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [target, rendered]);

  useEffect(() => {
    if (!rendered) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [rendered, onClose]);

  const counts = useMemo(() => {
    const list = rendered?.participants || [];
    return {
      all: list.length,
      confirmed: list.filter((p) => p.status === "confirmed").length,
      pending: list.filter((p) => p.status === "pending").length,
    };
  }, [rendered]);

  const filtered = useMemo(() => {
    const list = rendered?.participants || [];
    const q = search.trim().toLowerCase();
    return list.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.full_name.toLowerCase().includes(q) ||
        p.whatsapp.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.ticket_name.toLowerCase().includes(q)
      );
    });
  }, [rendered, search, statusFilter]);

  if (!rendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/75 backdrop-blur-xs transition-opacity duration-300 ease-out ${
        visible ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ws-participants-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full max-w-2xl max-h-[90dvh] sm:max-h-[86vh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border-t sm:border border-zinc-800 bg-white text-zinc-950 shadow-2xl dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 will-change-transform transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          visible
            ? "translate-y-0 sm:scale-100 opacity-100"
            : "translate-y-full sm:translate-y-6 sm:scale-95 opacity-0"
        }`}
      >
        {/* Obsidian Header */}
        <div className="bg-zinc-950 text-white px-5 pt-3 pb-4 sm:px-6 sm:pt-5 sm:pb-5 space-y-3 shrink-0 border-b border-zinc-800">
          <div className="flex justify-center sm:hidden" aria-hidden="true">
            <span className="h-1 w-10 rounded-full bg-white/30" />
          </div>

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 block">
                Data Peserta Workshop
              </span>
              <h2
                id="ws-participants-modal-title"
                className="text-base sm:text-lg font-extrabold tracking-tight text-white truncate"
              >
                {rendered.title}
              </h2>
              <p className="text-xs text-zinc-400 tabular-nums">
                <strong className="text-white">{counts.confirmed}</strong> terkonfirmasi
                {!rendered.unlimited_quota && rendered.capacity > 0
                  ? ` dari ${rendered.capacity} kursi`
                  : ""}
                {counts.pending > 0 ? ` · ${counts.pending} menunggu` : ""}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup data peserta"
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-zinc-200 hover:bg-white/20 hover:text-white transition-colors cursor-pointer"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          {/* Search + Status Filter */}
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <div className="relative flex-1">
              <Search
                size={14}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, WhatsApp, atau email..."
                className="w-full h-9 pl-9 pr-3 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-zinc-400 focus:border-white/40 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(
                [
                  ["all", `Semua (${counts.all})`],
                  ["confirmed", `Sah (${counts.confirmed})`],
                  ["pending", `Pending (${counts.pending})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`h-9 px-3 rounded-xl text-[11px] font-bold transition-colors cursor-pointer tabular-nums ${
                    statusFilter === key
                      ? "bg-white text-zinc-950"
                      : "bg-white/10 text-zinc-300 hover:bg-white/15 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Participants List Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 bg-zinc-50/80 dark:bg-zinc-950">
          {filtered.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <div className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-zinc-200/80 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                <Users size={18} aria-hidden="true" />
              </div>
              <p className="text-sm font-bold text-zinc-900 dark:text-white">
                {rendered.participants.length === 0
                  ? "Belum ada peserta mendaftar"
                  : "Peserta tidak ditemukan"}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {rendered.participants.length === 0
                  ? "Data peserta akan muncul di sini setelah ada yang mendaftar."
                  : "Coba ubah kata kunci pencarian atau filter status."}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filtered.map((p) => {
                const st = REG_STATUS_BADGE[p.status] || {
                  label: p.status,
                  className: "bg-zinc-700 text-white",
                };
                const waHref = toWaHref(p.whatsapp);
                return (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-zinc-200 bg-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-zinc-950 truncate dark:text-white">
                          {p.full_name}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${st.className}`}
                        >
                          {st.label}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 truncate">
                        {p.ticket_name}
                        {p.total_amount > 0
                          ? ` · Rp ${p.total_amount.toLocaleString("id-ID")}`
                          : " · Gratis"}
                        {p.email ? ` · ${p.email}` : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {waHref ? (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 text-xs font-semibold text-zinc-900 hover:border-zinc-950 hover:bg-zinc-100 transition-colors tabular-nums dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                        >
                          <Phone size={12} aria-hidden="true" />
                          <span>{p.whatsapp}</span>
                        </a>
                      ) : p.whatsapp ? (
                        <span className="text-xs font-mono text-zinc-600 dark:text-zinc-400">
                          {p.whatsapp}
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-zinc-200 bg-white px-5 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-4 shrink-0 dark:border-zinc-800 dark:bg-zinc-950">
          <Link
            href={`/admin/workshop/${rendered.id}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 text-xs font-bold text-zinc-900 hover:bg-zinc-100 transition-colors dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          >
            <ExternalLink size={13} aria-hidden="true" />
            <span>Kelola Penuh</span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-xl bg-zinc-950 px-5 text-xs font-bold text-white hover:bg-zinc-800 transition-colors cursor-pointer dark:bg-white dark:text-zinc-950"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
