"use client";

import React, { useState, useMemo, useTransition } from "react";
import Link from "next/link";
import {
  Briefcase,
  Globe,
  Plus,
  Trash2,
  Edit,
  Search,
  X,
  Eye,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  GripVertical,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DeleteConfirmDialog } from "@/components/ui/DeleteConfirmDialog";
import { PartnerLogoImage } from "@/components/partners/PartnerLogoImage";
import {
  deletePartnerAction,
  togglePartnerActiveAction,
  updatePartnersOrderAction,
} from "@/lib/actions/partner-actions";
import { toast } from "sonner";

function InstagramIcon({ size = 13, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

interface Partner {
  id: string;
  name: string;
  type: string;
  logo_url: string;
  logo_dark_white?: boolean | null;
  website_url: string;
  instagram_url: string;
  contact_person: string;
  contact_wa: string;
  description: string;
  partnership_since: string;
  is_active: boolean;
  is_featured: boolean;
  order_index: number;
  created_at: string;
}

interface PartnerClientProps {
  initialPartners: Partner[];
  paginationLimit?: number;
}

const PARTNER_TYPES = [
  { value: "kafe", label: "Kafe / Venue" },
  { value: "kampus", label: "Kampus / Sekolah" },
  { value: "brand", label: "Brand / Bisnis" },
  { value: "media", label: "Media Partner" },
  { value: "sponsor", label: "Sponsor" },
  { value: "lainnya", label: "Lainnya" },
];

export default function PartnerClient({ initialPartners }: PartnerClientProps) {
  const [partners, setPartners] = useState<Partner[]>(initialPartners);
  const [partnerToDelete, setPartnerToDelete] = useState<Partner | null>(null);
  const [partnerDetail, setPartnerDetail] = useState<Partner | null>(null);
  const [isPending, startTransition] = useTransition();

  // Drag & drop state
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const canReorder =
    search.trim() === "" && typeFilter === "all" && statusFilter === "all";

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getTypeLabel = (type: string) => {
    const found = PARTNER_TYPES.find((t) => t.value === type);
    return found ? found.label : type;
  };

  // Toggle Active Inline
  const handleToggleActive = (partnerId: string, currentStatus: boolean, name: string) => {
    startTransition(async () => {
      const res = await togglePartnerActiveAction(partnerId, currentStatus);
      if (res.success) {
        setPartners((prev) =>
          prev.map((p) => (p.id === partnerId ? { ...p, is_active: !currentStatus } : p))
        );
        toast.success(`Status aktif "${name}" berhasil diubah.`);
      } else {
        toast.error("Gagal mengubah status aktif: " + res.error);
      }
    });
  };

  // Persist new partner order
  const persistReorderedList = (nextList: Partner[], previousList: Partner[]) => {
    const normalized = nextList.map((p, idx) => ({
      ...p,
      order_index: idx + 1,
    }));
    const payload = normalized.map((p) => ({
      id: p.id,
      order_index: p.order_index,
    }));

    setPartners(normalized);

    startTransition(async () => {
      const res = await updatePartnersOrderAction(payload);
      if (res.success) {
        toast.success("Urutan partner berhasil disimpan.");
      } else {
        setPartners(previousList);
        toast.error("Gagal menyimpan urutan: " + res.error);
      }
    });
  };

  // Shift Left / Right (works seamlessly on mobile & desktop)
  const handleShiftOrder = (index: number, direction: "left" | "right") => {
    if (!canReorder) return;
    const targetIndex = direction === "left" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= partners.length) return;

    const previous = partners;
    const next = [...partners];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    persistReorderedList(next, previous);
  };

  // Drag & Drop handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    if (!canReorder) return;
    setDraggedId(id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", id);
  };

  const handleDragOver = (e: React.DragEvent, targetId: string) => {
    if (!canReorder || !draggedId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverId !== targetId) {
      setDragOverId(targetId);
    }
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = draggedId || e.dataTransfer.getData("text/plain");
    setDraggedId(null);
    setDragOverId(null);

    if (!canReorder || !sourceId || sourceId === targetId) return;

    const fromIndex = partners.findIndex((p) => p.id === sourceId);
    const toIndex = partners.findIndex((p) => p.id === targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const previous = partners;
    const next = [...partners];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    persistReorderedList(next, previous);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverId(null);
  };

  // Confirm Delete
  const handleConfirmDelete = () => {
    if (!partnerToDelete) return;
    const { id, name } = partnerToDelete;
    setPartnerToDelete(null);

    startTransition(async () => {
      const res = await deletePartnerAction(id);
      if (res.success) {
        setPartners((prev) => prev.filter((p) => p.id !== id));
        toast.success(`Partner "${name}" berhasil dihapus.`);
      } else {
        toast.error("Gagal menghapus partner: " + res.error);
      }
    });
  };

  // Filtered dataset
  const filteredPartners = useMemo(() => {
    return partners.filter((p) => {
      const query = search.toLowerCase();
      const matchesSearch =
        p.name.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query) ||
        p.contact_person.toLowerCase().includes(query);

      const matchesType = typeFilter === "all" || p.type === typeFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && p.is_active) ||
        (statusFilter === "inactive" && !p.is_active);

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [partners, search, typeFilter, statusFilter]);

  return (
    <div className="space-y-5 pb-28 md:pb-12 text-zinc-800 dark:text-zinc-200">
      {/* ═══ TOP HEADER ═══ */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-default/60 pb-4">
        <div>
          <span className="text-[9px] uppercase tracking-[0.25em] font-bold text-text-muted">
            [ KOMUNITAS ]
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary mt-0.5">
            Partner &amp; Kolaborator
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Seret kartu atau gunakan tombol kiri/kanan untuk mengatur urutan tampil di landing page.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Header Quick Search */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari partner, kontak..."
              className="w-full h-9 pl-9 pr-8 text-xs rounded-full bg-bg-well/70 border border-border-default focus:border-text-primary focus:outline-none transition-all placeholder:text-text-muted"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Action Button Header Desktop */}
          <Link
            href="/admin/partner/addPartner"
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-bold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 transition-all shadow-xs cursor-pointer shrink-0"
          >
            <Plus size={14} className="stroke-[2.5]" />
            <span>Tambah Partner</span>
          </Link>
        </div>
      </div>

      {/* ═══ SUMMARY STATS / FILTER CAPSULES ═══ */}
      <div className="p-1.5 bg-zinc-100/90 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-white/10 rounded-2xl overflow-x-auto no-scrollbar scroll-smooth flex items-center gap-1.5 shadow-2xs">
        <button
          type="button"
          onClick={() => {
            setStatusFilter("all");
            setTypeFilter("all");
          }}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 inline-flex items-center gap-2 transition-all cursor-pointer select-none ${
            statusFilter === "all" && typeFilter === "all"
              ? "bg-white dark:bg-zinc-800 text-text-primary shadow-xs border border-border-default/60"
              : "text-text-secondary hover:text-text-primary hover:bg-white/50 dark:hover:bg-zinc-800/50"
          }`}
        >
          <span>Semua Partner</span>
          <span className="px-2 py-0.5 rounded-full bg-zinc-200/80 dark:bg-zinc-950 text-[10px] font-extrabold font-mono">
            {partners.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter("active");
            setTypeFilter("all");
          }}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 inline-flex items-center gap-2 transition-all cursor-pointer select-none ${
            statusFilter === "active"
              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-xs"
              : "text-text-secondary hover:text-text-primary hover:bg-white/50 dark:hover:bg-zinc-800/50"
          }`}
        >
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Aktif</span>
          <span className="px-2 py-0.5 rounded-full bg-white/20 dark:bg-zinc-950 text-[10px] font-extrabold font-mono">
            {partners.filter((p) => p.is_active).length}
          </span>
        </button>

        {PARTNER_TYPES.map((t) => {
          const count = partners.filter((p) => p.type === t.value).length;
          if (count === 0) return null;
          const isSelected = typeFilter === t.value && statusFilter === "all";
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => {
                setTypeFilter(t.value);
                setStatusFilter("all");
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 inline-flex items-center gap-2 transition-all cursor-pointer select-none ${
                isSelected
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-xs"
                  : "text-text-secondary hover:text-text-primary hover:bg-white/50 dark:hover:bg-zinc-800/50"
              }`}
            >
              <span>{t.label}</span>
              <span className="px-2 py-0.5 rounded-full bg-zinc-200/80 dark:bg-zinc-950 text-[10px] font-extrabold font-mono">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Info Bar Reorder */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-text-secondary">
        <div className="flex items-center gap-2">
          <GripVertical className="w-3.5 h-3.5 text-text-muted shrink-0" />
          {canReorder ? (
            <span>
              <strong className="text-text-primary">Mode Atur Urutan Aktif:</strong> seret kotak logo ke posisi lain (desktop) atau tekan panah kiri/kanan.
            </span>
          ) : (
            <span>
              Menampilkan {filteredPartners.length} partner terfilter.{" "}
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setTypeFilter("all");
                  setStatusFilter("all");
                }}
                className="font-bold text-text-primary underline underline-offset-2 cursor-pointer"
              >
                Reset filter
              </button>{" "}
              untuk mengatur urutan landing page.
            </span>
          )}
        </div>
        {isPending && (
          <span className="font-mono text-[10px] font-semibold text-text-muted">
            Menyimpan perubahan...
          </span>
        )}
      </div>

      {/* ═══ LANDING-PAGE STYLE ARCHITECTURAL LOGO GRID (2-col Mobile, 3-col Tablet, 4-col Desktop) ═══ */}
      {filteredPartners.length === 0 ? (
        <div className="bg-bg-card border border-border-default/70 rounded-3xl p-10 text-center text-text-muted">
          <Briefcase className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p className="text-xs font-semibold">Tidak ada data partner ditemukan.</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#0e0e11] overflow-hidden">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 pt-px pl-px">
            {filteredPartners.map((p, index) => {
              const isDragging = draggedId === p.id;
              const isDragTarget = dragOverId === p.id && draggedId !== p.id;
              const canMoveLeft = canReorder && index > 0;
              const canMoveRight = canReorder && index < filteredPartners.length - 1;

              return (
                <div
                  key={p.id}
                  draggable={canReorder}
                  onDragStart={(e) => handleDragStart(e, p.id)}
                  onDragOver={(e) => handleDragOver(e, p.id)}
                  onDragLeave={() => {
                    if (dragOverId === p.id) setDragOverId(null);
                  }}
                  onDrop={(e) => handleDrop(e, p.id)}
                  onDragEnd={handleDragEnd}
                  className={`group relative -mt-px -ml-px border border-zinc-200/90 dark:border-white/10 flex flex-col justify-between transition-all select-none ${
                    canReorder ? "cursor-grab active:cursor-grabbing" : ""
                  } ${
                    isDragging
                      ? "opacity-40 bg-zinc-100 dark:bg-zinc-900"
                      : isDragTarget
                        ? "bg-zinc-100/90 dark:bg-white/10 ring-2 ring-inset ring-zinc-950 dark:ring-white z-10"
                        : "bg-white dark:bg-white/[0.02] hover:bg-zinc-50/80 dark:hover:bg-white/[0.05]"
                  } ${!p.is_active ? "opacity-65" : ""}`}
                >
                  {/* Top Bar: Position # + Drag Handle + Active Status */}
                  <div className="flex items-center justify-between gap-1.5 px-2.5 sm:px-3.5 pt-2.5 sm:pt-3">
                    <div className="flex items-center gap-1 text-[10px] font-mono font-bold text-zinc-500 dark:text-zinc-400">
                      {canReorder && (
                        <GripVertical
                          size={12}
                          className="text-zinc-400 dark:text-zinc-500 hidden sm:inline-block shrink-0"
                        />
                      )}
                      <span className="tabular-nums">#{index + 1}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleActive(p.id, p.is_active, p.name)}
                      className={`px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                        p.is_active
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                          : "bg-zinc-500/10 text-zinc-500 dark:text-zinc-400 border border-zinc-500/20"
                      }`}
                    >
                      {p.is_active ? "Aktif" : "Nonaktif"}
                    </button>
                  </div>

                  {/* Center Stage: Landing-Page Style Logo Preview */}
                  <div
                    onClick={() => setPartnerDetail(p)}
                    className="flex items-center justify-center h-24 sm:h-32 px-3 sm:px-5 py-3 cursor-pointer"
                    title={`Lihat detail ${p.name}`}
                  >
                    {p.logo_url ? (
                      <PartnerLogoImage
                        src={p.logo_url}
                        alt={p.name}
                        width={220}
                        height={88}
                        className="max-h-16 sm:max-h-20 w-auto max-w-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                        darkWhiteClassName="dark:brightness-0 dark:invert dark:opacity-95"
                        darkWhiteMode={p.logo_dark_white ?? null}
                      />
                    ) : (
                      <span className="text-xs sm:text-sm font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100 text-center line-clamp-2">
                        {p.name}
                      </span>
                    )}
                  </div>

                  {/* Bottom Info & Controls */}
                  <div className="px-2.5 sm:px-3.5 pb-2.5 sm:pb-3 pt-2 border-t border-zinc-200/70 dark:border-white/[0.07] space-y-2">
                    <div className="min-w-0">
                      <p className="text-[11px] sm:text-xs font-bold text-zinc-950 dark:text-zinc-100 truncate">
                        {p.name}
                      </p>
                      <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                        {getTypeLabel(p.type)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-1">
                      {/* Left / Right Position Shift Buttons */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={!canMoveLeft || isPending}
                          onClick={() => handleShiftOrder(index, "left")}
                          aria-label={`Geser ${p.name} ke kiri`}
                          title="Geser ke kiri"
                          className="size-7 sm:size-7 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-zinc-950 dark:hover:border-white text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white flex items-center justify-center transition-colors disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ChevronLeft size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={!canMoveRight || isPending}
                          onClick={() => handleShiftOrder(index, "right")}
                          aria-label={`Geser ${p.name} ke kanan`}
                          title="Geser ke kanan"
                          className="size-7 sm:size-7 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-zinc-950 dark:hover:border-white text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white flex items-center justify-center transition-colors disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ChevronRight size={13} />
                        </button>
                      </div>

                      {/* CRUD Action Icons */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPartnerDetail(p)}
                          aria-label={`Detail ${p.name}`}
                          title="Detail Partner"
                          className="size-7 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Eye size={12} />
                        </button>
                        <Link
                          href={`/admin/partner/addPartner?id=${p.id}`}
                          aria-label={`Edit ${p.name}`}
                          title="Edit Partner"
                          className="size-7 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Edit size={12} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setPartnerToDelete(p)}
                          aria-label={`Hapus ${p.name}`}
                          title="Hapus Partner"
                          className="size-7 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-red-500/10 hover:border-red-300 dark:hover:border-red-800 text-red-500 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══ FLOATING BOTTOM CONTROLS (Mobile Dock) ═══ */}
      <div className="md:hidden fixed bottom-6 inset-x-0 z-30 pointer-events-none flex justify-center px-4">
        <div className="pointer-events-auto bg-zinc-900/95 dark:bg-[#18181b]/95 backdrop-blur-xl border border-white/10 shadow-2xl rounded-full px-3 py-1.5 flex items-center gap-2 text-white">
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className={`w-9 h-9 rounded-full flex items-center justify-center text-zinc-400 hover:text-white active:scale-95 transition-all cursor-pointer relative ${
                  typeFilter !== "all" || statusFilter !== "all" ? "text-white bg-zinc-800" : ""
                }`}
                title="Filter Partner"
              >
                <SlidersHorizontal className="w-4 h-4" />
                {(typeFilter !== "all" || statusFilter !== "all") && (
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#fff19c]" />
                )}
              </button>
            </PopoverTrigger>
            <PopoverContent
              side="top"
              align="center"
              className="w-64 p-3.5 rounded-3xl shadow-2xl bg-white dark:bg-[#18181b] border border-border-default/80 text-text-primary space-y-3 mb-2 z-50 max-h-72 overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-border-default/50 pb-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted">
                  Filter Partner
                </span>
                {(typeFilter !== "all" || statusFilter !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setTypeFilter("all");
                      setStatusFilter("all");
                    }}
                    className="text-[10px] font-bold text-red-500 hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider">
                  Kategori
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTypeFilter("all")}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                      typeFilter === "all"
                        ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-xs"
                        : "bg-bg-well text-text-secondary hover:text-text-primary border border-border-default/60"
                    }`}
                  >
                    Semua
                  </button>
                  {PARTNER_TYPES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setTypeFilter(t.value)}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                        typeFilter === t.value
                          ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-xs"
                          : "bg-bg-well text-text-secondary hover:text-text-primary border border-border-default/60"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <Link
            href="/admin/partner/addPartner"
            className="h-9 px-4 rounded-full bg-white text-zinc-900 dark:bg-white dark:text-zinc-900 hover:bg-zinc-100 flex items-center gap-1.5 text-xs font-bold shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer shrink-0"
            title="Tambah Partner Baru"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Tambah</span>
          </Link>
        </div>
      </div>

      {/* ═══ DETAIL MODAL ═══ */}
      <Dialog open={Boolean(partnerDetail)} onOpenChange={(open) => !open && setPartnerDetail(null)}>
        <DialogContent className="max-w-xl bg-white dark:bg-zinc-950 border-0 sm:border border-border-default p-6 rounded-none sm:rounded-3xl">
          <DialogHeader className="pb-3 border-b border-border-default/60">
            <DialogTitle className="text-base font-black text-text-primary">
              Detail Partner &amp; Kolaborator
            </DialogTitle>
          </DialogHeader>

          {partnerDetail && (
            <div className="space-y-4 pt-2 text-xs">
              <div className="rounded-2xl overflow-hidden border border-border-default aspect-video max-h-56 mx-auto bg-zinc-50 dark:bg-[#111114] flex items-center justify-center p-6">
                {partnerDetail.logo_url ? (
                  <PartnerLogoImage
                    src={partnerDetail.logo_url}
                    alt={partnerDetail.name}
                    width={260}
                    height={110}
                    className="max-h-full max-w-full object-contain"
                    darkWhiteClassName="dark:brightness-0 dark:invert dark:opacity-95"
                    darkWhiteMode={partnerDetail.logo_dark_white ?? null}
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-bg-well border border-border-default/50 flex items-center justify-center text-text-muted font-bold text-2xl">
                    {partnerDetail.name.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="px-2.5 py-0.5 rounded-full bg-bg-well text-[10px] font-bold text-text-secondary border border-border-default/50 uppercase">
                    {getTypeLabel(partnerDetail.type)}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      partnerDetail.is_active
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                        : "bg-zinc-500/10 text-zinc-500 border border-zinc-500/20"
                    }`}
                  >
                    {partnerDetail.is_active ? "Aktif" : "Nonaktif"}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-text-primary">
                  {partnerDetail.name}
                </h3>
                <p className="text-text-muted font-mono text-[11px] mt-0.5">
                  Kemitraan Sejak: {formatDate(partnerDetail.partnership_since)}
                </p>
              </div>

              {partnerDetail.description && (
                <div className="p-3 bg-bg-well/50 rounded-xl border border-border-default/40">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block mb-1">
                    Deskripsi
                  </span>
                  <p className="text-text-secondary leading-relaxed">
                    {partnerDetail.description}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-bg-well/50 rounded-xl border border-border-default/40">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block mb-1">
                    Contact Person
                  </span>
                  <p className="font-semibold text-text-primary">
                    {partnerDetail.contact_person || "-"}
                  </p>
                  <p className="text-text-muted font-mono text-[11px] mt-0.5">
                    {partnerDetail.contact_wa || "Tidak ada nomor"}
                  </p>
                </div>

                <div className="p-3 bg-bg-well/50 rounded-xl border border-border-default/40">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block mb-1">
                    Kategori &amp; Status
                  </span>
                  <p className="font-semibold text-text-primary">
                    {getTypeLabel(partnerDetail.type)}
                  </p>
                  <p className="text-text-muted font-mono text-[11px] mt-0.5">
                    {partnerDetail.is_active ? "Status Kemitraan Aktif" : "Status Nonaktif"}
                  </p>
                </div>
              </div>

              {(partnerDetail.website_url || partnerDetail.instagram_url) && (
                <div className="flex flex-col sm:flex-row items-center gap-2 pt-2">
                  {partnerDetail.website_url && (
                    <a
                      href={partnerDetail.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:flex-1 h-10 rounded-xl bg-text-primary text-bg-card hover:opacity-90 flex items-center justify-center gap-2 font-bold text-xs shadow-xs transition-opacity"
                    >
                      <Globe size={14} />
                      <span>Kunjungi Website</span>
                    </a>
                  )}
                  {partnerDetail.instagram_url && (
                    <a
                      href={partnerDetail.instagram_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full sm:flex-1 h-10 rounded-xl flex items-center justify-center gap-2 font-bold text-xs shadow-xs transition-colors ${
                        partnerDetail.website_url
                          ? "border border-border-default bg-bg-card hover:bg-bg-well text-text-primary"
                          : "bg-text-primary text-bg-card hover:opacity-90"
                      }`}
                    >
                      <InstagramIcon size={14} />
                      <span>Lihat Instagram</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ═══ DELETE CONFIRM DIALOG ═══ */}
      <DeleteConfirmDialog
        isOpen={Boolean(partnerToDelete)}
        onOpenChange={(open) => !open && setPartnerToDelete(null)}
        title="Hapus Partner"
        description={`Apakah Anda yakin ingin menghapus partner "${partnerToDelete?.name}"? Data partner ini akan dihapus secara permanen.`}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
