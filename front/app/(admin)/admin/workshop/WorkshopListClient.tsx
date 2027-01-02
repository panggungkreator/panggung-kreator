"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Eye,
  Pencil,
  ExternalLink,
  X,
  SlidersHorizontal,
  Calendar,
  Users,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import AdminPagination from "@/components/admin/AdminPagination";
import { publishTicketedEventAction } from "@/lib/actions/event-actions";
import { getPublicSiteHref } from "@/lib/utils/url";
import {
  WorkshopDetailModal,
  type WorkshopDetailModalItem,
} from "./WorkshopDetailModal";
import {
  WorkshopParticipantsModal,
  type WorkshopParticipantsModalTarget,
} from "./WorkshopParticipantsModal";

export type WorkshopListItem = WorkshopDetailModalItem;

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  draft: {
    label: "Draf",
    className: "bg-[#E8C025] text-zinc-950 font-bold",
  },
  published: {
    label: "Terbit",
    className: "bg-emerald-600 text-white font-bold",
  },
  closed: {
    label: "Ditutup",
    className: "bg-orange-600 text-white font-bold",
  },
  completed: {
    label: "Selesai",
    className: "bg-indigo-600 text-white font-bold",
  },
  cancelled: {
    label: "Dibatalkan",
    className: "bg-red-600 text-white font-bold",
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
  const router = useRouter();
  const [items, setItems] = useState<WorkshopListItem[]>(initialItems);
  const [search, setSearch] = useState("");
  const [modeFilter, setModeFilter] = useState<"all" | "offline" | "online">("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedWorkshop, setSelectedWorkshop] =
    useState<WorkshopListItem | null>(null);
  const [participantsTarget, setParticipantsTarget] =
    useState<WorkshopParticipantsModalTarget | null>(null);
  const [publishingId, setPublishingId] = useState<string | null>(null);

  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  const limit = paginationLimit && paginationLimit > 0 ? paginationLimit : 10;

  useEffect(() => {
    setCurrentPage(1);
  }, [search, modeFilter, statusFilter]);

  const counts = useMemo(() => {
    let offline = 0;
    let online = 0;
    for (const item of items) {
      if (item.delivery_mode === "online") online += 1;
      else offline += 1;
    }
    return { all: items.length, offline, online };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (modeFilter !== "all" && item.delivery_mode !== modeFilter) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q)
      );
    });
  }, [items, search, modeFilter, statusFilter]);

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
    if (price === null) return "Belum diatur";
    if (price === 0) return "Gratis";
    return `Rp ${price.toLocaleString("id-ID")}`;
  };

  const handleQuickPublish = async (item: WorkshopListItem) => {
    if (publishingId) return;
    setPublishingId(item.id);
    try {
      const res = await publishTicketedEventAction(item.id);
      if (!res.success) {
        const firstMissing =
          "validationErrors" in res && Array.isArray(res.validationErrors)
            ? res.validationErrors[0]
            : null;
        if (firstMissing && "validationErrors" in res && Array.isArray(res.validationErrors)) {
          toast.info(`Lengkapi dulu sebelum terbit: ${firstMissing.message}`);
          const qs = new URLSearchParams({
            intent: "publish",
            missing: firstMissing.field,
            errors: JSON.stringify(res.validationErrors),
          });
          router.push(`/admin/workshop/${item.id}/edit?${qs.toString()}`);
          return;
        }
        toast.error(res.error || "Gagal menerbitkan workshop.");
        return;
      }
      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, status: "published" } : row
        )
      );
      toast.success(`"${item.title}" berhasil diterbitkan ke /acara.`);
      router.refresh();
    } finally {
      setPublishingId(null);
    }
  };

  const openParticipantsModal = (item: WorkshopListItem) => {
    setSelectedWorkshop(null);
    setParticipantsTarget({
      id: item.id,
      title: item.title,
      capacity: item.capacity,
      unlimited_quota: item.unlimited_quota,
      participants: item.participants,
    });
  };

  return (
    <div className="space-y-6 pb-28 md:pb-12">
      {/* High-Contrast Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] font-bold text-zinc-600 dark:text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-[#E8C025]" aria-hidden="true" />
            Akademi Panggung Kreator
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950 dark:text-white mt-1">
            Workshop & Kelas Online
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Kelola workshop tatap muka dan kelas daring, harga tiket, serta publikasi acara.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul atau lokasi..."
              className="w-full h-10 pl-10 pr-8 text-xs font-medium rounded-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:border-zinc-950 dark:focus:border-white focus:outline-none transition-colors shadow-2xs"
            />
            {search && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <Link
            href="/admin/workshop/create"
            className="hidden sm:inline-flex items-center gap-1.5 h-10 px-5 rounded-full text-xs font-bold text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors shrink-0 shadow-xs"
          >
            <Plus size={15} className="stroke-[2.5]" aria-hidden="true" />
            <span>Buat Workshop</span>
          </Link>
        </div>
      </div>

      {/* High-Contrast Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="p-1 bg-zinc-200/75 dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl overflow-x-auto no-scrollbar flex items-center gap-1 w-full md:w-auto">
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
                className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 inline-flex items-center gap-2 transition-colors cursor-pointer select-none ${
                  active
                    ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow-xs"
                    : "text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:bg-white/70 dark:hover:bg-zinc-800"
                }`}
              >
                <span>{label}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                    active
                      ? "bg-white/20 text-white dark:bg-zinc-950/15 dark:text-zinc-950"
                      : "bg-zinc-300/80 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="hidden md:flex flex-wrap items-center gap-1.5">
          {STATUS_OPTIONS.map((opt) => {
            const active = statusFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                  active
                    ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow-2xs"
                    : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white border border-zinc-300 dark:border-zinc-700"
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
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-12 text-center space-y-3 shadow-xs">
          <p className="text-base font-bold text-zinc-950 dark:text-white">
            {items.length === 0
              ? "Belum ada workshop atau kelas online"
              : "Tidak ada workshop yang sesuai filter"}
          </p>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
            {items.length === 0
              ? "Gunakan tombol Buat Workshop untuk membuat draf pertama. Acara mingguan komunitas tetap dikelola di menu Komunitas."
              : "Coba ubah kata kunci pencarian atau reset filter moda dan status."}
          </p>
          {hasActiveFilter && (
            <div className="pt-2">
              <button
                type="button"
                onClick={resetFilters}
                className="h-9 px-5 rounded-full bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 text-xs font-bold transition-colors cursor-pointer"
              >
                Reset Filter
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Compact, Scannable High-Contrast Card Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginatedItems.map((item) => {
              const badge = STATUS_BADGE[item.status] || STATUS_BADGE.draft;
              const isPublishing = publishingId === item.id;
              return (
                <article
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-xs hover:border-zinc-900/40 hover:shadow-md transition-all dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-600"
                >
                  {/* Top Banner / Accent Strip */}
                  <button
                    type="button"
                    onClick={() => setSelectedWorkshop(item)}
                    className="relative block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
                    aria-label={`Lihat detail ${item.title}`}
                  >
                    {item.poster_url ? (
                      <div className="relative aspect-[4/1] w-full overflow-hidden bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800">
                        <img
                          src={item.poster_url}
                          alt={item.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                        />
                      </div>
                    ) : (
                      <div className="h-2 w-full bg-zinc-950 dark:bg-zinc-800 relative">
                        <div className="absolute inset-y-0 left-0 w-20 bg-[#E8C025]" />
                      </div>
                    )}
                  </button>

                  {/* Compact Quick-Glance Body */}
                  <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                    <div className="space-y-2">
                      {/* Status & Mode Only */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] tracking-tight ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-900 text-zinc-100 dark:bg-zinc-800 dark:text-zinc-200">
                            {item.delivery_mode === "online" ? "Online" : "Offline"}
                          </span>
                        </div>
                        <span className="text-sm font-extrabold text-zinc-950 tabular-nums dark:text-white">
                          {item.payment_mode === "manual" && item.price_tbd
                            ? "Belum ditentukan"
                            : formatPrice(item.min_price)}
                        </span>
                      </div>

                      {/* Title */}
                      <button
                        type="button"
                        onClick={() => setSelectedWorkshop(item)}
                        className="block text-left text-base font-extrabold tracking-tight text-zinc-950 group-hover:underline decoration-2 underline-offset-4 cursor-pointer dark:text-white leading-snug line-clamp-2"
                      >
                        {item.title}
                      </button>

                      {/* Date Only */}
                      <div className="flex items-center gap-1.5 text-xs text-zinc-600 tabular-nums dark:text-zinc-400">
                        <Calendar
                          size={13}
                          className="shrink-0 text-zinc-900 dark:text-zinc-300"
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                          {formatDate(item.event_date)}
                        </span>
                        <span className="text-zinc-400">·</span>
                        <span>{item.start_time.slice(0, 5)} WIB</span>
                      </div>
                    </div>

                    {/* Compact Icon Action Bar: Detail, Peserta, Edit, Terbit */}
                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-zinc-200/80 dark:border-zinc-800">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedWorkshop(item)}
                          title="Lihat Detail"
                          aria-label={`Lihat detail ${item.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-zinc-50 text-zinc-900 hover:border-zinc-950 hover:bg-zinc-100 transition-colors cursor-pointer dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:border-white"
                        >
                          <Eye size={14} aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={() => openParticipantsModal(item)}
                          title="Cek Data Peserta"
                          aria-label={`Cek data peserta ${item.title}`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 text-xs font-bold text-zinc-900 hover:border-zinc-950 hover:bg-zinc-100 transition-colors cursor-pointer tabular-nums dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:border-white"
                        >
                          <Users size={13} aria-hidden="true" />
                          <span>
                            {item.confirmed_count}
                            {!item.unlimited_quota && item.capacity > 0
                              ? `/${item.capacity}`
                              : ""}
                          </span>
                        </button>

                        <Link
                          href={`/admin/workshop/${item.id}/edit`}
                          title="Edit Workshop"
                          aria-label={`Edit ${item.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-900 hover:border-zinc-950 hover:bg-zinc-100 transition-colors dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:border-white"
                        >
                          <Pencil size={13} aria-hidden="true" />
                        </Link>
                      </div>

                      {item.status === "draft" ? (
                        <button
                          type="button"
                          disabled={isPublishing}
                          onClick={() => handleQuickPublish(item)}
                          title="Terbitkan ke /acara"
                          aria-label={`Terbitkan ${item.title}`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer shadow-2xs"
                        >
                          {isPublishing ? (
                            <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 size={13} aria-hidden="true" />
                          )}
                          <span>Terbit</span>
                        </button>
                      ) : (
                        <a
                          href={getPublicSiteHref(`/acara/${item.slug}`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Buka halaman publik"
                          aria-label={`Buka halaman publik ${item.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950 text-white hover:bg-zinc-800 transition-colors dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                        >
                          <ExternalLink size={13} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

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

      {/* Mobile Floating Action Dock */}
      <div className="md:hidden fixed bottom-6 inset-x-0 z-30 pointer-events-none flex justify-center px-4">
        <div className="pointer-events-auto bg-zinc-950/95 backdrop-blur-xl border border-white/15 shadow-2xl rounded-full px-3 py-1.5 flex items-center gap-2 text-white">
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label="Filter workshop"
                className={`w-9 h-9 rounded-full flex items-center justify-center text-zinc-300 hover:text-white active:scale-95 transition-all cursor-pointer relative ${
                  modeFilter !== "all" || statusFilter !== "all"
                    ? "text-white bg-zinc-800"
                    : ""
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                {(modeFilter !== "all" || statusFilter !== "all") && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#E8C025]" />
                )}
              </button>
            </PopoverTrigger>
            <PopoverContent
              side="top"
              align="center"
              className="w-72 p-4 rounded-3xl shadow-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-950 dark:text-white space-y-3.5 mb-2 z-50"
            >
              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Filter Workshop
                </span>
                {(modeFilter !== "all" || statusFilter !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setModeFilter("all");
                      setStatusFilter("all");
                    }}
                    className="text-[10px] font-bold text-red-600 hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 block">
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
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                        modeFilter === key
                          ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                          : "bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-300 dark:border-zinc-700"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 block">
                  Status
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setStatusFilter(opt.value)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                        statusFilter === opt.value
                          ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                          : "bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-300 dark:border-zinc-700"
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
            className="h-9 px-4 rounded-full bg-white text-zinc-950 hover:bg-zinc-100 flex items-center gap-1.5 text-xs font-bold active:scale-95 transition-all shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>Buat</span>
          </Link>
        </div>
      </div>

      {/* Animated Detail Modal */}
      <WorkshopDetailModal
        item={selectedWorkshop}
        onClose={() => setSelectedWorkshop(null)}
        onOpenParticipants={openParticipantsModal}
      />

      {/* Animated Participants Modal */}
      <WorkshopParticipantsModal
        target={participantsTarget}
        onClose={() => setParticipantsTarget(null)}
      />
    </div>
  );
}
