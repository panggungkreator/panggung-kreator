"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  X,
  Calendar,
  MapPin,
  Globe,
  Users,
  Pencil,
  ExternalLink,
  CheckCircle2,
  Lock,
  Unlock,
  Loader2,
  Phone,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import {
  publishTicketedEventAction,
  toggleEventPublicCheckoutAction,
  updateTicketedEventStatusAction,
} from "@/lib/actions/event-actions";
import { getPublicSiteHref } from "@/lib/utils/url";
import type { EventSpeaker } from "@/lib/events/catalog";
import type { WorkshopPaymentMode } from "@/lib/events/workshop-details";
import type { WorkshopParticipantPreview } from "./WorkshopParticipantsModal";

export interface WorkshopDetailModalItem {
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
  allow_public_checkout: boolean;
  poster_url: string | null;
  summary: string | null;
  support_contact: string | null;
  speakers: EventSpeaker[];
  unlimited_quota: boolean;
  payment_mode: WorkshopPaymentMode;
  price_tbd?: boolean;
  manual_contact_name: string | null;
  manual_contact_whatsapp: string | null;
  ticket_count: number;
  min_price: number | null;
  confirmed_count: number;
  participants: WorkshopParticipantPreview[];
}

const MODAL_STATUS_STYLE: Record<string, { label: string; pill: string }> = {
  draft: {
    label: "Draf",
    pill: "bg-[#E8C025] text-zinc-950 font-bold",
  },
  published: {
    label: "Terbit",
    pill: "bg-emerald-500 text-white font-bold",
  },
  closed: {
    label: "Pendaftaran Ditutup",
    pill: "bg-orange-500 text-white font-bold",
  },
  completed: {
    label: "Selesai",
    pill: "bg-indigo-500 text-white font-bold",
  },
  cancelled: {
    label: "Dibatalkan",
    pill: "bg-red-600 text-white font-bold",
  },
};

function formatDateLong(dateStr: string) {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatPrice(price: number | null) {
  if (price === null) return "Belum diatur";
  if (price === 0) return "Gratis";
  return `Rp ${price.toLocaleString("id-ID")}`;
}

export function WorkshopDetailModal({
  item,
  onClose,
  onOpenParticipants,
}: {
  item: WorkshopDetailModalItem | null;
  onClose: () => void;
  onOpenParticipants?: (item: WorkshopDetailModalItem) => void;
}) {
  const router = useRouter();
  const [rendered, setRendered] = useState<WorkshopDetailModalItem | null>(item);
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState(item?.status || "draft");
  const [allowPublicCheckout, setAllowPublicCheckout] = useState(
    Boolean(item?.allow_public_checkout)
  );
  const [busyAction, setBusyAction] = useState<string | null>(null);

  useEffect(() => {
    if (item) {
      setRendered(item);
      setStatus(item.status);
      setAllowPublicCheckout(item.allow_public_checkout);
      setVisible(false);
    } else {
      setVisible(false);
      const timer = setTimeout(() => setRendered(null), 300);
      return () => clearTimeout(timer);
    }
  }, [item]);

  useEffect(() => {
    if (!item || !rendered) return;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setVisible(true));
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [item, rendered]);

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

  if (!rendered) return null;

  const statusMeta = MODAL_STATUS_STYLE[status] || MODAL_STATUS_STYLE.draft;

  const handlePublish = async () => {
    setBusyAction("publish");
    try {
      const res = await publishTicketedEventAction(rendered.id);
      if (!res.success) {
        const firstMissing =
          "validationErrors" in res && Array.isArray(res.validationErrors)
            ? res.validationErrors[0]
            : null;
        if (firstMissing && "validationErrors" in res && Array.isArray(res.validationErrors)) {
          toast.info(`Lengkapi dulu sebelum terbit: ${firstMissing.message}`);
          onClose();
          const qs = new URLSearchParams({
            intent: "publish",
            missing: firstMissing.field,
            errors: JSON.stringify(res.validationErrors),
          });
          router.push(`/admin/workshop/${rendered.id}/edit?${qs.toString()}`);
          return;
        }
        toast.error(res.error || "Gagal menerbitkan workshop.");
        return;
      }
      setStatus("published");
      toast.success("Workshop berhasil diterbitkan ke halaman /acara.");
      router.refresh();
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleCheckout = async () => {
    const next = !allowPublicCheckout;
    setBusyAction("checkout");
    try {
      const res = await toggleEventPublicCheckoutAction(rendered.id, next);
      if (!res.success) {
        toast.error(res.error || "Gagal mengubah status pendaftaran.");
        return;
      }
      setAllowPublicCheckout(next);
      toast.success(
        next
          ? "Pendaftaran publik berhasil dibuka."
          : "Pendaftaran publik dikunci kembali."
      );
      router.refresh();
    } finally {
      setBusyAction(null);
    }
  };

  const handleCloseRegistration = async () => {
    setBusyAction("close");
    try {
      const res = await updateTicketedEventStatusAction(rendered.id, "closed");
      if (!res.success) {
        toast.error(res.error || "Gagal menutup pendaftaran.");
        return;
      }
      setStatus("closed");
      toast.success("Pendaftaran workshop ditutup.");
      router.refresh();
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/75 backdrop-blur-xs transition-opacity duration-300 ease-out ${
        visible ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ws-detail-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full max-w-2xl max-h-[92dvh] sm:max-h-[90vh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border-t sm:border border-zinc-800 bg-white text-zinc-950 shadow-2xl dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 will-change-transform transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          visible
            ? "translate-y-0 sm:scale-100 opacity-100"
            : "translate-y-full sm:translate-y-6 sm:scale-95 opacity-0"
        }`}
      >
        {/* Bold Obsidian Header */}
        <div className="relative bg-zinc-950 text-white px-5 pt-3 pb-4 sm:px-6 sm:pt-6 sm:pb-5 space-y-3 shrink-0 border-b border-zinc-800">
          <div className="flex justify-center sm:hidden" aria-hidden="true">
            <span className="h-1 w-10 rounded-full bg-white/30" />
          </div>

          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] tracking-tight ${statusMeta.pill}`}
                >
                  {statusMeta.label}
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/12 text-zinc-100 border border-white/15">
                  {rendered.delivery_mode === "online" ? "Online" : "Offline"}
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/12 text-zinc-100 border border-white/15">
                  {rendered.payment_mode === "manual"
                    ? "Bayar Manual (WA)"
                    : "Bayar Mayar"}
                </span>
                {rendered.includes_membership && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Bundel Member
                  </span>
                )}
              </div>

              <h2
                id="ws-detail-modal-title"
                className="text-lg sm:text-xl font-extrabold tracking-tight text-white leading-snug"
              >
                {rendered.title}
              </h2>
              <p className="text-xs font-mono text-zinc-400 truncate">
                /acara/{rendered.slug}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup detail workshop"
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-zinc-200 hover:bg-white/20 hover:text-white transition-colors cursor-pointer"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* High-Contrast Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-5 bg-zinc-50/70 dark:bg-zinc-950">
          {rendered.poster_url && (
            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-950 aspect-[4/1] shadow-xs dark:border-zinc-800">
              <img
                src={rendered.poster_url}
                alt={rendered.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Key Metrics Strip */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Harga Tiket
              </span>
              <p className="mt-1 text-base sm:text-lg font-extrabold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                {rendered.payment_mode === "manual" && rendered.price_tbd
                  ? "Belum ditentukan"
                  : formatPrice(rendered.min_price)}
              </p>
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {rendered.payment_mode === "manual" && rendered.price_tbd
                  ? "Info via WhatsApp"
                  : `${rendered.ticket_count} kategori`}
              </span>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Peserta
              </span>
              <p className="mt-1 text-base sm:text-lg font-extrabold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                {rendered.confirmed_count}
                {!rendered.unlimited_quota && rendered.capacity > 0 && (
                  <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                    {" "}
                    / {rendered.capacity}
                  </span>
                )}
              </p>
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {rendered.unlimited_quota ? "tanpa batas" : "terkonfirmasi"}
              </span>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Pendaftaran
              </span>
              <p
                className={`mt-1 text-base sm:text-lg font-extrabold tracking-tight ${
                  allowPublicCheckout
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-zinc-900 dark:text-zinc-200"
                }`}
              >
                {allowPublicCheckout ? "Dibuka" : "Terkunci"}
              </p>
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {rendered.payment_mode === "manual" ? "Via WhatsApp" : "Via Mayar"}
              </span>
            </div>
          </div>

          {/* Schedule, Location & Contact Details */}
          <div className="rounded-2xl border border-zinc-200 bg-white divide-y divide-zinc-200/80 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900 dark:divide-zinc-800">
            <div className="flex items-start gap-3.5 p-4">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-zinc-950">
                <Calendar size={16} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Jadwal Pelaksanaan (WIB)
                </span>
                <p className="mt-0.5 text-sm font-bold text-zinc-950 dark:text-white">
                  {formatDateLong(rendered.event_date)}
                </p>
                <p className="text-xs font-semibold text-zinc-600 tabular-nums dark:text-zinc-300">
                  {rendered.start_time.slice(0, 5)}
                  {rendered.end_time ? ` – ${rendered.end_time.slice(0, 5)}` : ""} WIB
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-4">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-zinc-950">
                {rendered.delivery_mode === "online" ? (
                  <Globe size={16} aria-hidden="true" />
                ) : (
                  <MapPin size={16} aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {rendered.delivery_mode === "online" ? "Platform" : "Lokasi"}
                </span>
                <p className="mt-0.5 text-sm font-bold text-zinc-950 dark:text-white">
                  {rendered.location || "Belum diatur"}
                </p>
              </div>
            </div>

            {(rendered.support_contact ||
              (rendered.payment_mode === "manual" &&
                rendered.manual_contact_whatsapp)) && (
              <div className="flex items-start gap-3.5 p-4">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-zinc-950">
                  <Phone size={16} aria-hidden="true" />
                </div>
                <div className="min-w-0 space-y-1">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Kontak & Penanggung Jawab
                  </span>
                  {rendered.payment_mode === "manual" &&
                    rendered.manual_contact_whatsapp && (
                      <p className="text-sm font-bold text-zinc-950 tabular-nums dark:text-white">
                        PJ Bayar Manual: {rendered.manual_contact_name || "Admin"} ·{" "}
                        {rendered.manual_contact_whatsapp}
                      </p>
                    )}
                  {rendered.support_contact && (
                    <p className="text-xs font-semibold text-zinc-700 tabular-nums dark:text-zinc-300">
                      Bantuan: {rendered.support_contact}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Speakers */}
          {rendered.speakers.length > 0 && (
            <div className="space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                Pembicara ({rendered.speakers.length})
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {rendered.speakers.map((sp, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    {sp.photo_url ? (
                      <img
                        src={sp.photo_url}
                        alt={sp.name}
                        className="size-11 rounded-xl object-cover border border-zinc-200 dark:border-zinc-700 shrink-0"
                      />
                    ) : (
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-xs font-extrabold text-white dark:bg-white dark:text-zinc-950">
                        <UserCheck size={16} aria-hidden="true" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-zinc-950 truncate dark:text-white">
                        {sp.name}
                      </p>
                      <p className="text-xs font-medium text-zinc-600 truncate dark:text-zinc-400">
                        {sp.role || "Pembicara"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Summary */}
          {rendered.summary && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-1 dark:border-zinc-800 dark:bg-zinc-900">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Ringkasan
              </span>
              <p className="text-xs sm:text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                {rendered.summary}
              </p>
            </div>
          )}

          {/* Quick Status Controls */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-3 dark:border-zinc-800 dark:bg-zinc-900">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Kontrol Publikasi & Pendaftaran
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {status === "draft" && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handlePublish}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {busyAction === "publish" ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={14} />
                  )}
                  <span>Terbitkan ke /acara</span>
                </button>
              )}

              {status === "published" && (
                <>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={handleToggleCheckout}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer ${
                      allowPublicCheckout
                        ? "border border-zinc-300 bg-zinc-100 text-zinc-900 hover:bg-zinc-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                        : "bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950"
                    }`}
                  >
                    {busyAction === "checkout" ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : allowPublicCheckout ? (
                      <Lock size={14} />
                    ) : (
                      <Unlock size={14} />
                    )}
                    <span>
                      {allowPublicCheckout
                        ? "Kunci Pendaftaran"
                        : "Buka Pendaftaran Publik"}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={handleCloseRegistration}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-orange-300 bg-orange-50 px-3.5 text-xs font-bold text-orange-700 hover:bg-orange-100 disabled:opacity-50 transition-colors cursor-pointer dark:border-orange-900 dark:bg-orange-950/50 dark:text-orange-300"
                  >
                    {busyAction === "close" && (
                      <Loader2 size={14} className="animate-spin" />
                    )}
                    <span>Tutup Pendaftaran</span>
                  </button>
                </>
              )}

              {status !== "draft" && (
                <a
                  href={getPublicSiteHref(`/acara/${rendered.slug}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 text-xs font-bold text-zinc-900 hover:bg-zinc-100 transition-colors dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                >
                  <ExternalLink size={13} aria-hidden="true" />
                  <span>Lihat Halaman Publik</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Crisp Action Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 border-t border-zinc-200 bg-white px-5 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-4 shrink-0 dark:border-zinc-800 dark:bg-zinc-950">
          {onOpenParticipants ? (
            <button
              type="button"
              onClick={() => onOpenParticipants(rendered)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-zinc-300 bg-zinc-50 px-4 text-xs font-bold text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              <Users size={14} aria-hidden="true" />
              <span>Peserta ({rendered.confirmed_count})</span>
            </button>
          ) : (
            <Link
              href={`/admin/workshop/${rendered.id}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-zinc-300 bg-zinc-50 px-4 text-xs font-bold text-zinc-900 hover:bg-zinc-100 transition-colors dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              <Users size={14} aria-hidden="true" />
              <span>Peserta ({rendered.confirmed_count})</span>
            </Link>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-zinc-300 px-4 text-xs font-bold text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Tutup
            </button>
            <Link
              href={`/admin/workshop/${rendered.id}/edit`}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-zinc-950 px-5 text-xs font-bold text-white hover:bg-zinc-800 transition-colors dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <Pencil size={13} aria-hidden="true" />
              <span>Edit Workshop</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
