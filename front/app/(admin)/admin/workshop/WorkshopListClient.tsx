"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Globe,
  MapPin,
  Eye,
  Pencil,
  ExternalLink,
  Sparkles,
  Ticket,
} from "lucide-react";

export interface WorkshopListItem {
  id: string;
  title: string;
  event_type: string;
  event_date: string;
  start_time: string;
  end_time: string;
  location: string;
  capacity: number;
  slug: string;
  delivery_mode: "offline" | "online";
  status: string;
  includes_membership: boolean;
  ticket_count: number;
  min_price: number | null;
  confirmed_count: number;
}

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  draft: {
    label: "Draf",
    className:
      "bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700",
  },
  published: {
    label: "Terbit",
    className:
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  },
  closed: {
    label: "Ditutup",
    className:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  },
  completed: {
    label: "Selesai",
    className:
      "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
  },
  cancelled: {
    label: "Dibatalkan",
    className:
      "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
  },
};

export default function WorkshopListClient({
  initialItems,
}: {
  initialItems: WorkshopListItem[];
}) {
  const [search, setSearch] = useState("");
  const [modeFilter, setModeFilter] = useState<"all" | "offline" | "online">("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialItems.filter((item) => {
      if (modeFilter !== "all" && item.delivery_mode !== modeFilter) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q)
      );
    });
  }, [initialItems, search, modeFilter, statusFilter]);

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border-default/60">
        <div>
          <span className="text-[9px] uppercase tracking-[0.25em] font-bold text-text-muted">
            [ AKADEMI · PENDAFTARAN & TIKET ]
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary mt-0.5">
            Workshop & Kelas Online
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Kelola workshop tatap muka dan kelas daring (tiket, kuota, pembayaran QRIS, peserta, dan check-in) terpisah dari absensi mingguan komunitas.
          </p>
        </div>

        <Link
          href="/admin/workshop/create"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-text-primary text-bg-card hover:opacity-90 text-xs font-bold transition-all shadow-xs shrink-0"
        >
          <Plus size={15} />
          <span>Buat Workshop / Kelas</span>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, slug, atau lokasi..."
            className="w-full h-9 pl-8 pr-3 text-xs rounded-xl border border-border-default bg-bg-card text-text-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["all", "offline", "online"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModeFilter(m)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
                modeFilter === m
                  ? "bg-text-primary text-bg-card"
                  : "bg-bg-well text-text-secondary hover:text-text-primary"
              }`}
            >
              {m === "all" ? "Semua Moda" : m === "online" ? "Online" : "Offline"}
            </button>
          ))}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 px-2.5 text-[11px] font-semibold rounded-xl border border-border-default bg-bg-card text-text-primary"
          >
            <option value="all">Semua Status</option>
            <option value="draft">Draf</option>
            <option value="published">Terbit</option>
            <option value="closed">Ditutup</option>
            <option value="completed">Selesai</option>
            <option value="cancelled">Dibatalkan</option>
          </select>
        </div>
      </div>

      {/* Content */}
      {filtered.length === 0 ? (
        <div className="bg-bg-card border border-border-default rounded-2xl p-10 text-center space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-bg-well mx-auto flex items-center justify-center text-text-muted">
            <Ticket size={20} />
          </div>
          <p className="text-sm font-bold text-text-primary">
            Belum ada Workshop / Kelas Online
          </p>
          <p className="text-xs text-text-secondary max-w-md mx-auto">
            Mulai dengan membuat draf workshop atau kelas online pertama Anda. Acara mingguan komunitas tetap berada di menu Komunitas → Acara & Event.
          </p>
          <div className="pt-2">
            <Link
              href="/admin/workshop/create"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-text-primary text-bg-card text-xs font-bold"
            >
              <Plus size={14} />
              <span>Buat Workshop / Kelas</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="bg-bg-card border border-border-default rounded-2xl overflow-x-auto shadow-xs">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="text-text-muted font-semibold border-b border-border-default bg-bg-well/50">
                <th className="py-3.5 px-4">Judul & Slug</th>
                <th className="py-3.5 px-4">Moda</th>
                <th className="py-3.5 px-4">Jadwal (WIB)</th>
                <th className="py-3.5 px-4">Tiket & Harga</th>
                <th className="py-3.5 px-4">Peserta</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default/40">
              {filtered.map((item) => {
                const badge = STATUS_BADGE[item.status] || STATUS_BADGE.draft;
                return (
                  <tr key={item.id} className="hover:bg-bg-well/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <Link
                        href={`/admin/workshop/${item.id}`}
                        className="font-bold text-text-primary hover:underline block"
                      >
                        {item.title}
                      </Link>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5">
                        <span className="text-[10px] font-mono text-text-muted">
                          /acara/{item.slug}
                        </span>
                        {item.includes_membership && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                            <Sparkles size={9} /> Bundel Member
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-bg-well border border-border-default">
                        {item.delivery_mode === "online" ? (
                          <>
                            <Globe size={11} /> Online
                          </>
                        ) : (
                          <>
                            <MapPin size={11} /> Offline
                          </>
                        )}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-text-secondary">
                      <div>{formatDate(item.event_date)}</div>
                      <div className="text-[10px]">
                        {item.start_time.slice(0, 5)}
                        {item.end_time ? `–${item.end_time.slice(0, 5)}` : ""} WIB
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-text-secondary">
                      <div>
                        {item.min_price === null
                          ? "-"
                          : item.min_price === 0
                            ? "Gratis"
                            : `Rp${item.min_price.toLocaleString("id-ID")}`}
                      </div>
                      <div className="text-[10px] text-text-muted">
                        {item.ticket_count} kategori
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <span className="font-bold text-text-primary">
                        {item.confirmed_count}
                      </span>
                      <span className="text-text-muted"> / {item.capacity}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {item.status !== "draft" && (
                          <Link
                            href={`/acara/${item.slug}`}
                            target="_blank"
                            title="Buka halaman publik"
                            className="p-1.5 rounded-lg border border-border-default hover:bg-bg-well text-text-secondary hover:text-text-primary"
                          >
                            <ExternalLink size={13} />
                          </Link>
                        )}
                        <Link
                          href={`/admin/workshop/${item.id}`}
                          title="Detail & Peserta"
                          className="p-1.5 rounded-lg border border-border-default hover:bg-bg-well text-text-secondary hover:text-text-primary"
                        >
                          <Eye size={13} />
                        </Link>
                        <Link
                          href={`/admin/workshop/${item.id}/edit`}
                          title="Edit Workshop"
                          className="p-1.5 rounded-lg border border-border-default hover:bg-bg-well text-text-secondary hover:text-text-primary"
                        >
                          <Pencil size={13} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
