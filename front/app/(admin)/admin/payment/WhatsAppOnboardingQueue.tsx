"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  MessageSquare,
  RefreshCw,
  CheckCircle2,
  ExternalLink,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import {
  confirmMemberGroupJoinedAction,
  retryMembershipWaDeliveryAction,
} from "@/lib/actions/membership-whatsapp-actions";

export interface AdminWaOnboardingRow {
  id: string;
  activation_key: string;
  source_type: "membership_checkout" | "event_bundle";
  source_reference: string;
  member_id: string;
  member_name: string;
  recipient: string | null;
  wa_opt_in: boolean;
  amount: number;
  status: string;
  attempts: number;
  max_attempts: number;
  last_error: string | null;
  invite_clicked_at: string | null;
  group_joined_status: "unverified" | "confirmed_by_admin" | "revoked";
  group_joined_confirmed_at: string | null;
  sent_at: string | null;
  created_at: string;
}

const STATUS_LABEL: Record<string, { label: string; className: string }> = {
  sent: {
    label: "Terkirim",
    className:
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  },
  queued: {
    label: "Antrean",
    className: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
  },
  failed: {
    label: "Gagal",
    className: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
  },
  needs_followup: {
    label: "Perlu Tindak Lanjut",
    className:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  },
  not_configured: {
    label: "Kanal WA Belum Aktif",
    className:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  },
  skipped_no_opt_in: {
    label: "Tanpa Opt-in WA",
    className:
      "bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700",
  },
};

export function WhatsAppOnboardingQueue({
  rows,
}: {
  rows: AdminWaOnboardingRow[];
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<
    "all" | "followup" | "unjoined" | "joined"
  >("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (filter === "followup") {
        return (
          r.status === "failed" ||
          r.status === "needs_followup" ||
          r.status === "not_configured"
        );
      }
      if (filter === "unjoined") {
        return r.group_joined_status !== "confirmed_by_admin";
      }
      if (filter === "joined") {
        return r.group_joined_status === "confirmed_by_admin";
      }
      return true;
    });
  }, [rows, filter]);

  const handleRetry = async (id: string) => {
    setBusyId(id);
    try {
      const res = await retryMembershipWaDeliveryAction(id);
      if (!res.success) {
        toast.error(res.error || "Pengiriman ulang WA gagal.");
        return;
      }
      toast.success("Undangan WA berhasil dikirim ulang!");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmJoined = async (id: string) => {
    setBusyId(id);
    try {
      const res = await confirmMemberGroupJoinedAction(id);
      if (!res.success) {
        toast.error(res.error || "Gagal menyimpan konfirmasi grup.");
        return;
      }
      toast.success("Status keanggotaan grup WA dikonfirmasi.");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="mt-8 bg-bg-card border border-border-default/70 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-default/60">
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
            <MessageSquare size={16} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-text-primary">
              Antrean Undangan Grup WA & Tindak Lanjut (WA-01 / WA-02)
            </h2>
            <p className="text-[11px] text-text-secondary">
              Memisahkan status pesan WA, klik tautan, dan konfirmasi keanggotaan grup untuk aktivasi Checkout Membership & Bundel Kelas.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["all", `Semua (${rows.length})`],
              ["followup", "Perlu Tindak Lanjut"],
              ["unjoined", "Belum Gabung Grup"],
              ["joined", "Sudah Gabung"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold cursor-pointer ${
                filter === key
                  ? "bg-text-primary text-bg-card"
                  : "bg-bg-well text-text-secondary hover:text-text-primary"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="text-center py-6 text-xs text-text-muted">
          Belum ada antrean undangan WA pada filter ini.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-border-default text-text-muted">
                <th className="py-2.5 pr-3">Member & WhatsApp</th>
                <th className="py-2.5 px-3">Asal & Referensi</th>
                <th className="py-2.5 px-3">Status Pesan WA</th>
                <th className="py-2.5 px-3">Klik & Keanggotaan</th>
                <th className="py-2.5 pl-3 text-right">Tindak Lanjut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default/50">
              {filtered.map((row) => {
                const badge = STATUS_LABEL[row.status] || {
                  label: row.status,
                  className: "bg-bg-well border-border-default",
                };
                const cleanWa = (row.recipient || "").replace(/\D/g, "");
                const waMeUrl = cleanWa.length >= 10 ? `https://wa.me/${cleanWa}` : null;

                return (
                  <tr key={row.id}>
                    <td className="py-3 pr-3">
                      <p className="font-bold text-text-primary">{row.member_name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] font-mono text-text-secondary">
                          {cleanWa || "Nomor tidak valid"}
                        </span>
                        {waMeUrl && (
                          <a
                            href={waMeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                          >
                            <span>Hubungi</span>
                            <ExternalLink size={10} />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-text-primary">
                        {row.source_type === "event_bundle"
                          ? "Bundel Kelas"
                          : "Checkout Membership"}
                      </p>
                      <p className="text-[10px] font-mono text-text-muted">
                        {row.source_reference} ·{" "}
                        {row.amount <= 0
                          ? "Gratis"
                          : `Rp${row.amount.toLocaleString("id-ID")}`}
                      </p>
                    </td>
                    <td className="py-3 px-3 space-y-1">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.className}`}
                      >
                        {row.status === "failed" && <AlertTriangle size={10} />}
                        {badge.label}
                      </span>
                      <p className="text-[10px] text-text-muted font-mono">
                        Percobaan: {row.attempts}/{row.max_attempts}
                      </p>
                      {row.last_error && (
                        <p className="text-[10px] text-red-500 max-w-xs">
                          {row.last_error}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3 space-y-1 text-[11px]">
                      <p className="text-text-secondary">
                        Klik tautan:{" "}
                        <strong>{row.invite_clicked_at ? "Sudah klik" : "Belum"}</strong>
                      </p>
                      <p>
                        Grup WA:{" "}
                        {row.group_joined_status === "confirmed_by_admin" ? (
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">
                            Terkonfirmasi Gabung
                          </span>
                        ) : (
                          <span className="text-text-muted">Belum terverifikasi</span>
                        )}
                      </p>
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {row.status !== "sent" && (
                          <button
                            type="button"
                            disabled={busyId === row.id}
                            onClick={() => handleRetry(row.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border-default hover:bg-bg-well text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            {busyId === row.id ? (
                              <Loader2 size={11} className="animate-spin" />
                            ) : (
                              <RefreshCw size={11} />
                            )}
                            <span>Kirim Ulang WA</span>
                          </button>
                        )}
                        {row.group_joined_status !== "confirmed_by_admin" && (
                          <button
                            type="button"
                            disabled={busyId === row.id}
                            onClick={() => handleConfirmJoined(row.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 size={11} />
                            <span>Tandai Gabung</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
