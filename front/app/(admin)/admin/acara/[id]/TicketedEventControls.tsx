"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Ticket,
  Globe,
  MapPin,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Lock,
  Unlock,
  Loader2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  publishTicketedEventAction,
  toggleEventPublicCheckoutAction,
  updateTicketedEventStatusAction,
} from "@/lib/actions/event-actions";
import type { EventRegistrationStatus } from "@/lib/events/catalog";

export interface TicketedSettingsSummary {
  slug: string;
  delivery_mode: "offline" | "online";
  status: EventRegistrationStatus;
  cancel_reason?: string | null;
  includes_membership: boolean;
  allow_public_checkout: boolean;
  ticket_count: number;
  min_price: number | null;
}

interface TicketedEventControlsProps {
  eventId: string;
  settings: TicketedSettingsSummary;
  canEdit: boolean;
}

const STATUS_BADGE: Record<
  EventRegistrationStatus,
  { label: string; className: string }
> = {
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
    label: "Pendaftaran Ditutup",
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

export function TicketedEventControls({
  eventId,
  settings,
  canEdit,
}: TicketedEventControlsProps) {
  const router = useRouter();
  const [status, setStatus] = useState<EventRegistrationStatus>(settings.status);
  const [allowPublicCheckout, setAllowPublicCheckout] = useState<boolean>(
    settings.allow_public_checkout
  );
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState(settings.cancel_reason || "");

  const badge = STATUS_BADGE[status] || STATUS_BADGE.draft;

  const handlePublish = async () => {
    setLoadingAction("publish");
    try {
      const res = await publishTicketedEventAction(eventId);
      if (!res.success) {
        toast.error(res.error || "Gagal menerbitkan kelas.");
        return;
      }
      setStatus("published");
      toast.success("Kelas berhasil diterbitkan ke halaman /acara!");
      router.refresh();
    } finally {
      setLoadingAction(null);
    }
  };

  const handleStatusChange = async (
    nextStatus: "closed" | "completed" | "cancelled",
    reason?: string
  ) => {
    setLoadingAction(nextStatus);
    try {
      const res = await updateTicketedEventStatusAction(eventId, nextStatus, reason);
      if (!res.success) {
        toast.error(res.error || "Gagal mengubah status acara.");
        return;
      }
      setStatus(nextStatus);
      setShowCancelModal(false);
      toast.success(`Status acara diubah menjadi ${STATUS_BADGE[nextStatus].label}.`);
      router.refresh();
    } finally {
      setLoadingAction(null);
    }
  };

  const handleToggleCheckout = async () => {
    const nextAllow = !allowPublicCheckout;
    setLoadingAction("checkout");
    try {
      const res = await toggleEventPublicCheckoutAction(eventId, nextAllow);
      if (!res.success) {
        toast.error(res.error || "Gagal memperbarui akses pendaftaran publik.");
        return;
      }
      setAllowPublicCheckout(nextAllow);
      toast.success(
        nextAllow
          ? "Pendaftaran publik dibuka! Pengunjung kini dapat mendaftar di /acara."
          : "Pendaftaran publik dikunci kembali."
      );
      router.refresh();
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="bg-bg-card border border-border-default/70 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Ticket size={18} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-text-primary">
                Pendaftaran Kelas & Workshop
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${badge.className}`}
              >
                {badge.label}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-bg-well border border-border-default text-text-secondary">
                {settings.delivery_mode === "online" ? (
                  <>
                    <Globe size={11} /> Online
                  </>
                ) : (
                  <>
                    <MapPin size={11} /> Offline
                  </>
                )}
              </span>
              {settings.includes_membership && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                  <Sparkles size={11} /> Termasuk Membership
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] text-text-secondary">
              <span className="font-mono">/acara/{settings.slug}</span>
              <span>•</span>
              <span>{settings.ticket_count} kategori tiket</span>
              <span>•</span>
              <span>
                {settings.min_price === null
                  ? "Harga belum diatur"
                  : settings.min_price === 0
                  ? "Mulai Gratis"
                  : `Mulai Rp${settings.min_price.toLocaleString("id-ID")}`}
              </span>
              {!allowPublicCheckout ? (
                <>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                    <Lock size={11} /> Tombol daftar publik terkunci
                  </span>
                </>
              ) : (
                <>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                    <Unlock size={11} /> Pendaftaran publik dibuka
                  </span>
                </>
              )}
            </div>

            {status === "cancelled" && settings.cancel_reason && (
              <p className="text-[11px] text-red-600 dark:text-red-400 mt-1.5">
                Alasan pembatalan: {settings.cancel_reason}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {status !== "draft" && (
            <Link
              href={`/acara/${settings.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border-default hover:border-text-primary text-xs font-semibold text-text-primary hover:bg-bg-well transition-colors"
            >
              <ExternalLink size={13} />
              <span>Halaman Publik</span>
            </Link>
          )}

          {canEdit && status === "draft" && (
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={handlePublish}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              {loadingAction === "publish" ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <CheckCircle2 size={13} />
              )}
              <span>Terbitkan Kelas</span>
            </button>
          )}

          {canEdit && status === "published" && (
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={handleToggleCheckout}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                allowPublicCheckout
                  ? "border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300"
                  : "bg-blue-600 hover:bg-blue-700 text-white"
              }`}
            >
              {loadingAction === "checkout" ? (
                <Loader2 size={13} className="animate-spin" />
              ) : allowPublicCheckout ? (
                <Lock size={13} />
              ) : (
                <Unlock size={13} />
              )}
              <span>
                {allowPublicCheckout
                  ? "Kunci Pendaftaran Publik"
                  : "Buka Pendaftaran Publik"}
              </span>
            </button>
          )}

          {canEdit && status === "published" && (
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={() => handleStatusChange("closed")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              {loadingAction === "closed" && (
                <Loader2 size={13} className="animate-spin" />
              )}
              <span>Tutup Pendaftaran</span>
            </button>
          )}

          {canEdit && (status === "published" || status === "closed") && (
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={() => handleStatusChange("completed")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border-default hover:bg-bg-well text-xs font-semibold text-text-secondary hover:text-text-primary transition-colors cursor-pointer disabled:opacity-50"
            >
              <span>Tandai Selesai</span>
            </button>
          )}

          {canEdit && status !== "cancelled" && status !== "completed" && (
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={() => setShowCancelModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-500/30 bg-red-500/5 hover:bg-red-500/15 text-red-600 dark:text-red-400 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              <XCircle size={13} />
              <span>Batalkan</span>
            </button>
          )}
        </div>
      </div>

      {/* Cancel Reason Modal */}
      {showCancelModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Batalkan Acara"
        >
          <div className="bg-bg-card border border-border-default rounded-2xl p-5 w-full max-w-md space-y-4 shadow-xl">
            <div>
              <h3 className="text-base font-bold text-text-primary">
                Batalkan Acara
              </h3>
              <p className="text-xs text-text-secondary mt-1">
                Acara yang dibatalkan tidak dihapus permanen agar jejak pesanan dan tindak lanjut peserta tetap aman.
              </p>
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-text-secondary block">
                Alasan Pembatalan *
              </label>
              <textarea
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Jelaskan alasan pembatalan dan rencana tindak lanjut..."
                className="w-full p-3 text-xs rounded-xl border border-border-default bg-bg-well/50 text-text-primary focus:outline-none focus:border-text-primary"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={loadingAction !== null}
                onClick={() => setShowCancelModal(false)}
                className="px-4 py-2 rounded-xl border border-border-default text-xs font-bold text-text-secondary hover:bg-bg-well cursor-pointer"
              >
                Kembali
              </button>
              <button
                type="button"
                disabled={loadingAction !== null || !cancelReason.trim()}
                onClick={() => handleStatusChange("cancelled", cancelReason)}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                {loadingAction === "cancelled" && (
                  <Loader2 size={13} className="animate-spin" />
                )}
                <span>Konfirmasi Batalkan</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
