"use client";

import React, { useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  UserCheck,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { checkinEventParticipantAction, checkinTicketCodeAction } from "@/lib/actions/event-checkin-actions";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import {
  adminMarkEventOrderRefundedAction,
  adminRecheckEventOrderAction,
  adminRetryMembershipFulfillmentAction,
} from "@/lib/actions/event-order-actions";

export interface EventParticipantRow {
  registrationId: string;
  orderId: string | null;
  orderReference: string | null;
  fullName: string;
  email: string;
  whatsapp: string;
  ticketName: string;
  registrationMode: string;
  registrationStatus: string;
  orderStatus: string | null;
  totalAmount: number;
  refundAmount: number;
  reviewReason: string | null;
  ticketCode: string | null;
  membershipStatus: string | null;
  checkedInAt: string | null;
}

interface EventParticipantsProps {
  eventId: string;
  capacity: number;
  participants: EventParticipantRow[];
  canEdit: boolean;
  allowTicketScan?: boolean;
}

export function EventParticipants({
  eventId,
  capacity,
  participants,
  canEdit,
  allowTicketScan = false,
}: EventParticipantsProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<
    "all" | "confirmed" | "pending" | "review" | "checked_in"
  >("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refundTarget, setRefundTarget] = useState<EventParticipantRow | null>(null);
  const [refundRef, setRefundRef] = useState("");
  const [refundAmount, setRefundAmount] = useState(0);
  const [revokeMembership, setRevokeMembership] = useState(false);
  const scanId = useId();
  const scanInput = useRef<HTMLInputElement>(null);
  const [scanCode, setScanCode] = useState("");
  const [scanResult, setScanResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  // AC-04.3: Laporan per acara (deduplikasi per registrationId)
  const report = useMemo(() => {
    const confirmed = participants.filter((p) => p.registrationStatus === "confirmed");
    const checkedIn = participants.filter((p) => Boolean(p.checkedInAt));
    const enrollEligible = confirmed.filter((p) => p.registrationMode === "enroll");
    const activationSuccess = enrollEligible.filter(
      (p) => p.membershipStatus === "granted"
    ).length;
    const activationFailed = enrollEligible.filter(
      (p) => p.membershipStatus === "retry" || p.membershipStatus === "pending"
    ).length;

    const grossRevenue = participants
      .filter((p) => p.orderStatus === "paid" || p.orderStatus === "refunded")
      .reduce((sum, p) => sum + (p.totalAmount || 0), 0);

    const totalRefunds = participants
      .filter((p) => p.orderStatus === "refunded")
      .reduce((sum, p) => sum + (p.refundAmount || 0), 0);

    return {
      confirmedCount: confirmed.length,
      checkedInCount: checkedIn.length,
      occupancyText:
        capacity > 0
          ? `${confirmed.length} / ${capacity} (${Math.round((confirmed.length / capacity) * 100)}%)`
          : "Tidak berlaku",
      activationText:
        enrollEligible.length > 0
          ? `${activationSuccess} sukses / ${activationFailed} tertunda`
          : "Tidak berlaku",
      grossRevenue,
      totalRefunds,
      netRevenue: Math.max(0, grossRevenue - totalRefunds),
    };
  }, [participants, capacity]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return participants.filter((p) => {
      if (filter === "confirmed" && p.registrationStatus !== "confirmed") return false;
      if (filter === "pending" && p.orderStatus !== "pending") return false;
      if (
        filter === "review" &&
        p.orderStatus !== "review" &&
        p.membershipStatus !== "retry"
      ) {
        return false;
      }
      if (filter === "checked_in" && !p.checkedInAt) return false;

      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        (p.orderReference || "").toLowerCase().includes(q) ||
        (p.ticketCode || "").toLowerCase().includes(q)
      );
    });
  }, [participants, filter, search]);

  const handleCheckin = async (row: EventParticipantRow) => {
    setBusyId(row.registrationId);
    try {
      const res = await checkinEventParticipantAction(eventId, row.registrationId);
      if (!res.success) {
        toast.error(res.error || "Check-in gagal.");
        return;
      }
      toast.success(res.message || "Check-in berhasil.");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleScan = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = scanCode.trim();
    if (!code || isScanning) return;
    setIsScanning(true);
    setScanResult(null);
    try {
      const result = await checkinTicketCodeAction(eventId, code);
      setScanResult({
        success: result.success,
        message: result.success ? result.message || "Check-in berhasil." : result.error || "Check-in gagal.",
      });
      if (result.success && !result.alreadyCheckedIn) router.refresh();
    } catch {
      setScanResult({ success: false, message: "Check-in belum dapat diproses. Silakan coba lagi." });
    } finally {
      setScanCode("");
      setIsScanning(false);
      scanInput.current?.focus();
    }
  };

  const handleRecheck = async (row: EventParticipantRow) => {
    if (!row.orderId) return;
    setBusyId(row.orderId);
    try {
      const res = await adminRecheckEventOrderAction(row.orderId, eventId);
      if (!res.success) {
        toast.error(res.error || "Gagal cek ulang ke Mayar.");
        return;
      }
      const delivery = res.result?.delivery;
      if (delivery?.error && delivery.sent) {
        toast.warning(delivery.error);
      } else if (delivery?.error) {
        toast.error(delivery.error);
      } else if (delivery?.sent) {
        toast.success("Email tiket sudah terkirim.");
      } else {
        toast.success(`Status terbaru: ${res.result?.status || "diperbarui"}`);
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleRetryActivation = async (row: EventParticipantRow) => {
    if (!row.orderId) return;
    setBusyId(row.orderId);
    try {
      const res = await adminRetryMembershipFulfillmentAction(row.orderId, eventId);
      if (!res.success) {
        toast.error(res.error || "Aktivasi ulang gagal.");
        return;
      }
      toast.success("Aktivasi membership berhasil dipulihkan!");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmRefund = async () => {
    if (!refundTarget?.orderId || !refundRef.trim()) return;
    setBusyId(refundTarget.orderId);
    try {
      const res = await adminMarkEventOrderRefundedAction({
        orderId: refundTarget.orderId,
        eventId,
        refundReference: refundRef,
        refundAmount,
        revokeBundledMembership: revokeMembership,
      });
      if (!res.success) {
        toast.error(res.error || "Gagal mencatat refund.");
        return;
      }
      toast.success("Refund berhasil dicatat.");
      setRefundTarget(null);
      setRefundRef("");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bg-bg-card border border-border-default/70 rounded-2xl p-4 sm:p-5 space-y-5 shadow-xs">
      {/* AC-04.3 Laporan Ringkas Acara */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-bg-well/50 border border-border-default/60">
          <p className="text-[10px] font-bold uppercase text-text-muted">Keterisian</p>
          <p className="text-sm font-bold font-mono text-text-primary mt-0.5">
            {report.occupancyText}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-bg-well/50 border border-border-default/60">
          <p className="text-[10px] font-bold uppercase text-text-muted">Peserta Hadir</p>
          <p className="text-sm font-bold font-mono text-text-primary mt-0.5">
            {report.checkedInCount} / {report.confirmedCount}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-bg-well/50 border border-border-default/60">
          <p className="text-[10px] font-bold uppercase text-text-muted">Aktivasi Membership</p>
          <p className="text-xs font-bold text-text-primary mt-1">
            {report.activationText}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-bg-well/50 border border-border-default/60">
          <p className="text-[10px] font-bold uppercase text-text-muted">Penerimaan Bersih</p>
          <p className="text-sm font-bold font-mono text-text-primary mt-0.5">
            Rp{report.netRevenue.toLocaleString("id-ID")}
          </p>
          {report.totalRefunds > 0 && (
            <p className="text-[10px] text-red-500 font-mono">
              Refund: Rp{report.totalRefunds.toLocaleString("id-ID")}
            </p>
          )}
        </div>
      </div>

      {allowTicketScan && canEdit && (
        <form onSubmit={handleScan} className="max-w-lg space-y-2">
          <Label htmlFor={scanId}>Pindai atau masukkan kode tiket</Label>
          <div className="flex flex-wrap gap-2">
            <Input id={scanId} ref={scanInput} value={scanCode} readOnly={isScanning}
              onChange={(event) => setScanCode(event.target.value)}
              placeholder="TKT-XXXXXXXX" autoComplete="off" spellCheck={false}
              className="min-w-0 flex-1 font-mono" />
            <Button type="submit" disabled={!scanCode.trim() || isScanning}>
              {isScanning ? "Memeriksa…" : "Check-in"}
            </Button>
          </div>
          <p role="status" aria-live="polite" className={scanResult?.success ? "text-sm text-emerald-700 dark:text-emerald-300" : "text-sm text-red-700 dark:text-red-300"}>
            {scanResult?.message}
          </p>
        </form>
      )}

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["all", "Semua"],
              ["confirmed", "Terkonfirmasi"],
              ["pending", "Pending"],
              ["review", "Bermasalah"],
              ["checked_in", "Hadir"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer transition-colors ${
                filter === key
                  ? "bg-text-primary text-bg-card"
                  : "bg-bg-well/60 text-text-secondary hover:text-text-primary"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama / referensi / kode..."
            className="w-full h-9 pl-8 pr-3 text-xs rounded-xl border border-border-default bg-bg-well/50 text-text-primary"
          />
        </div>
      </div>

      {/* Participant List */}
      {filtered.length === 0 ? (
        <p className="text-center py-8 text-xs text-text-muted">
          Belum ada peserta kelas yang cocok dengan filter.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-border-default text-text-muted">
                <th className="py-2.5 pr-3">Peserta</th>
                <th className="py-2.5 px-3">Tiket & Ref</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 pl-3 text-right">Aksi Petugas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default/50">
              {filtered.map((row) => (
                <tr key={row.registrationId}>
                  <td className="py-3 pr-3">
                    <p className="font-bold text-text-primary">{row.fullName}</p>
                    <p className="text-[11px] text-text-secondary">{row.email}</p>
                    <p className="text-[10px] font-mono text-text-muted">{row.whatsapp}</p>
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-semibold text-text-primary">{row.ticketName}</p>
                    <p className="text-[10px] font-mono text-text-muted">
                      {row.orderReference || "-"} ·{" "}
                      {row.totalAmount === 0
                        ? "Gratis"
                        : `Rp${row.totalAmount.toLocaleString("id-ID")}`}
                    </p>
                    {row.ticketCode && (
                      <p className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                        {row.ticketCode}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-3 space-y-1">
                    <div className="flex flex-wrap gap-1">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-bg-well border border-border-default">
                        {row.registrationStatus}
                      </span>
                      {row.checkedInAt && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 size={10} /> Hadir
                        </span>
                      )}
                      {row.orderStatus === "review" && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                          <AlertTriangle size={10} /> Review
                        </span>
                      )}
                    </div>
                    {row.reviewReason && (
                      <p className="text-[10px] text-amber-600 dark:text-amber-400 max-w-xs">
                        {row.reviewReason}
                      </p>
                    )}
                  </td>
                  <td className="py-3 pl-3 text-right">
                    {canEdit && (
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {row.registrationStatus === "confirmed" && !row.checkedInAt && (
                          <button
                            type="button"
                            disabled={busyId === row.registrationId}
                            onClick={() => handleCheckin(row)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            {busyId === row.registrationId ? (
                              <Loader2 size={11} className="animate-spin" />
                            ) : (
                              <UserCheck size={11} />
                            )}
                            <span>Check-in</span>
                          </button>
                        )}
                        {row.orderId &&
                          (["pending", "review", "paid", "free"].includes(row.orderStatus ?? "")) && (
                            <button
                              type="button"
                              disabled={busyId === row.orderId}
                              onClick={() => handleRecheck(row)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border-default hover:bg-bg-well text-[11px] font-semibold cursor-pointer"
                            >
                              <RefreshCw size={11} />
                              <span>{row.orderStatus === "paid" || row.orderStatus === "free" ? "Coba lagi pengiriman tiket" : "Cek Mayar"}</span>
                            </button>
                          )}
                        {row.orderId && row.membershipStatus === "retry" && (
                          <button
                            type="button"
                            disabled={busyId === row.orderId}
                            onClick={() => handleRetryActivation(row)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[11px] font-bold cursor-pointer"
                          >
                            <RotateCcw size={11} />
                            <span>Ulangi Aktivasi</span>
                          </button>
                        )}
                        {row.orderId &&
                          (row.orderStatus === "paid" || row.orderStatus === "review") && (
                            <button
                              type="button"
                              onClick={() => {
                                setRefundTarget(row);
                                setRefundAmount(row.totalAmount);
                                setRevokeMembership(false);
                              }}
                              className="px-2.5 py-1 rounded-lg border border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10 text-[11px] font-semibold cursor-pointer"
                            >
                              Refund
                            </button>
                          )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Refund Modal */}
      {refundTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Catat Refund Pesanan"
        >
          <div className="bg-bg-card border border-border-default rounded-2xl p-5 w-full max-w-md space-y-4">
            <h3 className="text-base font-bold text-text-primary">
              Catat Refund — {refundTarget.fullName}
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-text-secondary mb-1">
                  Referensi / Bukti Pengembalian Dana *
                </label>
                <input
                  type="text"
                  value={refundRef}
                  onChange={(e) => setRefundRef(e.target.value)}
                  placeholder="No. transfer / catatan bukti refund"
                  className="w-full h-9 px-3 rounded-xl border border-border-default bg-bg-well/50 text-text-primary"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-text-secondary mb-1">
                  Nominal Refund (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  max={refundTarget.totalAmount}
                  value={refundAmount}
                  onChange={(e) =>
                    setRefundAmount(Math.max(0, parseInt(e.target.value, 10) || 0))
                  }
                  className="w-full h-9 px-3 rounded-xl border border-border-default bg-bg-well/50 text-text-primary font-mono"
                />
              </div>
              {refundTarget.membershipStatus === "granted" && (
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={revokeMembership}
                    onChange={(e) => setRevokeMembership(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>Cabut juga hak membership bundel dari pesanan ini (tidak mencabut membership lama)</span>
                </label>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                className="px-4 py-2 rounded-xl border border-border-default text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={!refundRef.trim() || busyId === refundTarget.orderId}
                onClick={handleConfirmRefund}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Simpan Refund
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
