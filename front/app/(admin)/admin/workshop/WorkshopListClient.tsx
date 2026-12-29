"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Eye,
  Pencil,
  ExternalLink,
  X,
  SlidersHorizontal,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import AdminPagination from "@/components/admin/AdminPagination";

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
      "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  },
  published: {
    label: "Terbit",
    className:
      "bg-[#EDFFF4] text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  closed: {
    label: "Ditutup",
    className:
      "bg-[#FFF4EE] text-[#EA580C] dark:bg-orange-950/60 dark:text-orange-300",
  },
  completed: {
    label: "Selesai",
    className:
      "bg-[#EEF0FF] text-[#4338CA] dark:bg-indigo-950/60 dark:text-indigo-300",
  },
  cancelled: {
    label: "Dibatalkan",
    className:
      "bg-[#FFF0F0] text-[#DC2626] dark:bg-red-950/60 dark:text-red-300",
  },
};

const STATUS_OPTIONS = [
  { value: "all", label: "Semua Status" },
  { value: "draft", label: "Draf" },
  { value: "published", label: "Terbit" },
  { value: "closed", label: "Ditutup" },
  { value: "completed", label: "Selesai" },
  { value: "cancelled", label: "Dibatalkan" },
] as const;

export default function WorkshopListClient({
  initialItems,
  paginationLimit = 10,
}: {
  initialItems: WorkshopListItem[];
  paginationLimit?: number;
}) {
  const [search, setSearch] = useState("");
  const [modeFilter, setModeFilter] = useState<"all" | "offline" | "online">("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const limit = paginationLimit && paginationLimit > 0 ? paginationLimit : 10;

  useEffect(() => {
    setCurrentPage(1);
  }, [search, modeFilter, statusFilter]);

  const counts = useMemo(() => {
    let offline = 0;
    let online = 0;
    for (const item of initialItems) {
      if (item.delivery_mode === "online") online += 1;
      else offline += 1;
    }
    return { all: initialItems.length, offline, online };
  }, [initialItems]);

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

  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const startIndex = (currentPage - 1) * limit;
  const endIndex = Math.min(filtered.length, startIndex + limit);
  const paginatedItems = useMemo(
    () => filtered.slice(startIndex, endIndex),
    [filtered, startIndex, endIndex]
  );

  const hasActiveFilter =
    modeFilter !== "all" || statusFilter !== "all" || search.trim() !== "";

  const resetFilters = () => {
    setSearch("");
    setModeFilter("all");
    setStatusFilter("all");
  };

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const formatPrice = (price: number | null) => {
    if (price === null) return "-";
    if (price === 0) return "Gratis";
    return `Rp${price.toLocaleString("id-ID")}`;
  };

  return (
    <div className="space-y-6 pb-28 md:pb-12">
      {/* C-32 Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-default/60 pb-4">
        <div>
          <span className="text-[9px] uppercase tracking-[0.25em] font-bold text-text-muted block">
            [ AKADEMI ]
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary mt-0.5">
            Workshop & Kelas Online
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Kelola workshop tatap muka dan kelas daring, tiket, kuota, dan peserta.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search
              className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul, slug, atau lokasi..."
              className="w-full h-9 pl-9 pr-8 text-xs rounded-full bg-bg-well/70 border border-border-default text-text-primary placeholder:text-text-muted focus:border-text-primary focus:outline-none transition-colors"
            />
            {search && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <Link
            href="/admin/workshop/create"
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-bold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 transition-colors shrink-0"
          >
            <Plus size={14} className="stroke-[2.5]" aria-hidden="true" />
            <span>Buat Workshop</span>
          </Link>
        </div>
      </div>

      {/* Filter Bar (Desktop + Tablet) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Moda Capsule Strip */}
        <div className="p-1.5 bg-zinc-100/90 dark:bg-zinc-900/90 border border-border-default/80 rounded-2xl overflow-x-auto no-scrollbar flex items-center gap-1.5 w-full md:w-auto">
          {(
            [
              ["all", "Semua Moda", counts.all],
              ["offline", "Offline", counts.offline],
              ["online", "Online", counts.online],
            ] as const
          ).map(([key, label, count]) => {
            const active = modeFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setModeFilter(key)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold shrink-0 inline-flex items-center gap-2 transition-colors cursor-pointer select-none ${
                  active
                    ? "bg-white dark:bg-zinc-800 text-text-primary border border-border-default/60"
                    : "text-text-secondary hover:text-text-primary hover:bg-white/50 dark:hover:bg-zinc-800/50"
                }`}
              >
                <span>{label}</span>
                <span className="px-2 py-0.5 rounded-full bg-zinc-200/80 dark:bg-zinc-950 text-[10px] font-bold tabular-nums">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Desktop Status Chips */}
        <div className="hidden md:flex flex-wrap items-center gap-1.5">
          {STATUS_OPTIONS.map((opt) => {
            const active = statusFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                    : "bg-bg-well text-text-secondary hover:text-text-primary border border-border-default/60"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-bg-card border border-border-default rounded-2xl p-10 text-center space-y-2.5">
          <p className="text-sm font-semibold text-text-primary">
            {initialItems.length === 0
              ? "Belum ada workshop atau kelas online"
              : "Tidak ada workshop yang sesuai filter"}
          </p>
          <p className="text-xs text-text-secondary max-w-md mx-auto leading-relaxed">
            {initialItems.length === 0
              ? "Gunakan tombol Buat Workshop untuk membuat draf pertama. Acara mingguan komunitas tetap dikelola di menu Komunitas."
              : "Coba ubah kata kunci pencarian atau reset filter moda dan status."}
          </p>
          {hasActiveFilter && (
            <div className="pt-2">
              <button
                type="button"
                onClick={resetFilters}
                className="h-9 px-4 rounded-full border border-border-default bg-bg-well hover:bg-bg-well/80 text-xs font-semibold text-text-primary transition-colors cursor-pointer"
              >
                Reset Filter
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* C-35 Desktop Table */}
          <div className="hidden md:block bg-bg-card border border-border-default rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-xs font-semibold text-text-secondary border-b border-border-default bg-zinc-50/50 dark:bg-bg-well/50">
                    <th className="py-4 px-5 border-r border-border-default/60">
                      Judul & Slug
                    </th>
                    <th className="py-4 px-5 border-r border-border-default/60">
                      Moda
                    </th>
                    <th className="py-4 px-5 border-r border-border-default/60">
                      Jadwal (WIB)
                    </th>
                    <th className="py-4 px-5 border-r border-border-default/60">
                      Tiket & Harga
                    </th>
                    <th className="py-4 px-5 border-r border-border-default/60">
                      Peserta
                    </th>
                    <th className="py-4 px-5 border-r border-border-default/60">
                      Status
                    </th>
                    <th className="py-4 px-5 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-default/40 text-[13px]">
                  {paginatedItems.map((item) => {
                    const badge = STATUS_BADGE[item.status] || STATUS_BADGE.draft;
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-zinc-50/50 dark:hover:bg-bg-well/40 transition-colors"
                      >
                        <td className="py-4 px-5 border-r border-border-default/40">
                          <Link
                            href={`/admin/workshop/${item.id}`}
                            className="font-semibold text-text-primary hover:underline block"
                          >
                            {item.title}
                          </Link>
                          <div className="flex flex-wrap items-center gap-2 mt-0.5">
                            <span className="text-[11px] font-mono text-text-muted">
                              /acara/{item.slug}
                            </span>
                            {item.includes_membership && (
                              <span className="inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-bg-well text-text-secondary border border-border-default/70">
                                Bundel Member
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-5 border-r border-border-default/40">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-xl text-[11px] font-medium bg-bg-well text-text-primary border border-border-default/60">
                            {item.delivery_mode === "online" ? "Online" : "Offline"}
                          </span>
                        </td>
                        <td className="py-4 px-5 border-r border-border-default/40 tabular-nums text-text-secondary">
                          <div className="font-medium text-text-primary">
                            {formatDate(item.event_date)}
                          </div>
                          <div className="text-[11px] text-text-muted">
                            {item.start_time.slice(0, 5)}
                            {item.end_time ? ` - ${item.end_time.slice(0, 5)}` : ""} WIB
                          </div>
                        </td>
                        <td className="py-4 px-5 border-r border-border-default/40 tabular-nums">
                          <div className="font-semibold text-text-primary">
                            {formatPrice(item.min_price)}
                          </div>
                          <div className="text-[11px] text-text-muted">
                            {item.ticket_count} kategori
                          </div>
                        </td>
                        <td className="py-4 px-5 border-r border-border-default/40 tabular-nums">
                          <span className="font-semibold text-text-primary">
                            {item.confirmed_count}
                          </span>
                          <span className="text-text-muted"> / {item.capacity}</span>
                        </td>
                        <td className="py-4 px-5 border-r border-border-default/40">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-xl text-[11px] font-medium ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-4 px-5">
                          <div className="flex items-center justify-center gap-1.5">
                            {item.status !== "draft" && (
                              <Link
                                href={`/acara/${item.slug}`}
                                target="_blank"
                                aria-label={`Buka halaman publik ${item.title}`}
                                title="Buka halaman publik"
                                className="p-2 rounded-lg border border-border-default hover:bg-bg-well text-text-secondary hover:text-text-primary transition-colors"
                              >
                                <ExternalLink size={14} aria-hidden="true" />
                              </Link>
                            )}
                            <Link
                              href={`/admin/workshop/${item.id}`}
                              aria-label={`Lihat detail ${item.title}`}
                              title="Detail & Peserta"
                              className="p-2 rounded-lg border border-border-default hover:bg-bg-well text-text-secondary hover:text-text-primary transition-colors"
                            >
                              <Eye size={14} aria-hidden="true" />
                            </Link>
                            <Link
                              href={`/admin/workshop/${item.id}/edit`}
                              aria-label={`Edit ${item.title}`}
                              title="Edit Workshop"
                              className="p-2 rounded-lg border border-border-default hover:bg-bg-well text-text-secondary hover:text-text-primary transition-colors"
                            >
                              <Pencil size={14} aria-hidden="true" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* C-36 Mobile Cards */}
          <div className="md:hidden space-y-3.5">
            {paginatedItems.map((item) => {
              const badge = STATUS_BADGE[item.status] || STATUS_BADGE.draft;
              return (
                <div
                  key={item.id}
                  className="bg-bg-card border border-border-default/70 rounded-3xl p-4 space-y-3 active:scale-[0.99] transition-transform"
                >
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border-default/40">
                    <span className="px-2.5 py-0.5 rounded-xl bg-bg-well text-[11px] font-medium text-text-secondary border border-border-default/60">
                      {item.delivery_mode === "online" ? "Online" : "Offline"}
                    </span>
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-xl text-[11px] font-medium ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div>
                    <Link
                      href={`/admin/workshop/${item.id}`}
                      className="text-sm font-bold text-text-primary hover:underline block"
                    >
                      {item.title}
                    </Link>
                    <p className="text-[11px] font-mono text-text-muted mt-0.5 truncate">
                      /acara/{item.slug}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 bg-bg-well/50 p-2.5 rounded-xl border border-border-default/40 text-[11px] tabular-nums">
                    <div>
                      <span className="text-text-muted block text-[10px]">Jadwal</span>
                      <span className="font-semibold text-text-primary">
                        {formatDate(item.event_date)}
                      </span>
                    </div>
                    <div>
                      <span className="text-text-muted block text-[10px]">Harga</span>
                      <span className="font-semibold text-text-primary">
                        {formatPrice(item.min_price)}
                      </span>
                    </div>
                    <div>
                      <span className="text-text-muted block text-[10px]">Peserta</span>
                      <span className="font-semibold text-text-primary">
                        {item.confirmed_count} / {item.capacity}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border-default/40 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-text-secondary truncate">
                      {item.location}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.status !== "draft" && (
                        <Link
                          href={`/acara/${item.slug}`}
                          target="_blank"
                          aria-label={`Buka halaman publik ${item.title}`}
                          className="w-9 h-9 rounded-full border border-border-default flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-bg-well"
                        >
                          <ExternalLink size={14} aria-hidden="true" />
                        </Link>
                      )}
                      <Link
                        href={`/admin/workshop/${item.id}`}
                        aria-label={`Lihat detail ${item.title}`}
                        className="w-9 h-9 rounded-full border border-border-default flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-bg-well"
                      >
                        <Eye size={14} aria-hidden="true" />
                      </Link>
                      <Link
                        href={`/admin/workshop/${item.id}/edit`}
                        aria-label={`Edit ${item.title}`}
                        className="w-9 h-9 rounded-full border border-border-default flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-bg-well"
                      >
                        <Pencil size={14} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* C-38 Pagination */}
          <AdminPagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filtered.length}
            startIndex={startIndex}
            endIndex={endIndex}
            limit={limit}
            itemLabel="workshop"
            onPageChange={setCurrentPage}
          />
        </>
      )}

      {/* C-37 Mobile Floating Action Dock */}
      <div className="md:hidden fixed bottom-6 inset-x-0 z-30 pointer-events-none flex justify-center px-4">
        <div className="pointer-events-auto bg-zinc-900/95 dark:bg-[#18181b]/95 backdrop-blur-xl border border-white/10 shadow-2xl rounded-full px-3 py-1.5 flex items-center gap-2 text-white">
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label="Filter workshop"
                className={`w-9 h-9 rounded-full flex items-center justify-center text-zinc-400 hover:text-white active:scale-95 transition-all cursor-pointer relative ${
                  modeFilter !== "all" || statusFilter !== "all"
                    ? "text-white bg-zinc-800"
                    : ""
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                {(modeFilter !== "all" || statusFilter !== "all") && (
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#fff19c]" />
                )}
              </button>
            </PopoverTrigger>
            <PopoverContent
              side="top"
              align="center"
              className="w-72 p-4 rounded-3xl shadow-2xl bg-bg-card border border-border-default text-text-primary space-y-3.5 mb-2 z-50"
            >
              <div className="flex items-center justify-between border-b border-border-default/50 pb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                  Filter Workshop
                </span>
                {(modeFilter !== "all" || statusFilter !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setModeFilter("all");
                      setStatusFilter("all");
                    }}
                    className="text-[10px] font-bold text-red-500 hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-semibold text-text-secondary block">
                  Moda
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ["all", "Semua"],
                      ["offline", "Offline"],
                      ["online", "Online"],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setModeFilter(key)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                        modeFilter === key
                          ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                          : "bg-bg-well text-text-secondary border border-border-default/60"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-semibold text-text-secondary block">
                  Status
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setStatusFilter(opt.value)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                        statusFilter === opt.value
                          ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                          : "bg-bg-well text-text-secondary border border-border-default/60"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <Link
            href="/admin/workshop/create"
            className="h-9 px-4 rounded-full bg-white text-zinc-900 hover:bg-zinc-100 flex items-center gap-1.5 text-xs font-bold active:scale-95 transition-all shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>Buat</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
