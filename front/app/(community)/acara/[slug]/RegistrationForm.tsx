"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, LogIn, Sparkles, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import type { PublicTicketType } from "@/lib/events/public-catalog";
import { createEventRegistrationDraftAction } from "@/lib/actions/event-registration-actions";
import { reserveAndCheckoutEventOrderAction } from "@/lib/actions/event-order-actions";

interface RegistrationFormProps {
  eventSlug: string;
  termsVersion: string;
  includesMembership: boolean;
  tickets: PublicTicketType[];
  initialSelectedTicketId?: string;
  currentMember?: {
    id: string;
    full_name: string;
    email: string;
    whatsapp_number: string;
  } | null;
}

export function RegistrationForm({
  eventSlug,
  termsVersion,
  includesMembership,
  tickets,
  initialSelectedTicketId,
  currentMember,
}: RegistrationFormProps) {
  const router = useRouter();
  const defaultTicket =
    tickets.find((t) => t.id === initialSelectedTicketId) || tickets[0] || null;

  const [selectedTicketId, setSelectedTicketId] = useState<string>(
    defaultTicket?.id || ""
  );
  const [fullName, setFullName] = useState(currentMember?.full_name || "");
  const [email, setEmail] = useState(currentMember?.email || "");
  const [whatsapp, setWhatsapp] = useState(currentMember?.whatsapp_number || "");
  const [stageName, setStageName] = useState("");
  const [instagram, setInstagram] = useState("");
  const [tiktok, setTiktok] = useState("");
  const [profession, setProfession] = useState("");

  const [acceptedEventTerms, setAcceptedEventTerms] = useState(false);
  const [acceptedMembershipTerms, setAcceptedMembershipTerms] = useState(false);
  const [acceptedWaOptIn, setAcceptedWaOptIn] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentLink, setPaymentLink] = useState<string | null>(null);

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) || null;
  const isGuestEnroll = !currentMember && includesMembership;

  // Pertahankan pilihan tiket saat login tanpa menaruh PII di URL
  const loginReturnUrl = `/login?next=${encodeURIComponent(
    `/acara/${eventSlug}${selectedTicketId ? `?ticket=${selectedTicketId}` : ""}`
  )}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || isSubmitting) return;

    setError(null);
    setIsSubmitting(true);

    try {
      const draftRes = await createEventRegistrationDraftAction({
        eventSlug,
        ticketTypeId: selectedTicket.id,
        expectedPrice: selectedTicket.price,
        expectedTermsVersion: termsVersion,
        full_name: fullName,
        email,
        whatsapp_number: whatsapp,
        stage_name: isGuestEnroll ? stageName : undefined,
        instagram_handle: isGuestEnroll ? instagram : undefined,
        tiktok_handle: isGuestEnroll ? tiktok : undefined,
        profession: isGuestEnroll ? profession : undefined,
        accepted_event_terms: acceptedEventTerms,
        accepted_membership_terms: acceptedMembershipTerms,
        accepted_wa_opt_in: acceptedWaOptIn,
      });

      if (!draftRes.success || !draftRes.registrationId) {
        setError(draftRes.error || "Gagal memproses formulir pendaftaran.");
        toast.error(draftRes.error || "Gagal memproses pendaftaran.");
        setIsSubmitting(false);
        return;
      }

      const reserveRes = await reserveAndCheckoutEventOrderAction({
        registrationId: draftRes.registrationId,
        eventSlug,
      });

      if (!reserveRes.success || !reserveRes.orderId) {
        setError(reserveRes.error || "Gagal mereservasi kursi.");
        toast.error(reserveRes.error || "Gagal mereservasi kursi.");
        setIsSubmitting(false);
        return;
      }

      if (reserveRes.paymentUrl) {
        setPaymentLink(reserveRes.paymentUrl);
        toast.success("Kursi berhasil direservasi! Silakan selesaikan pembayaran QRIS.");
      } else {
        toast.success("Pendaftaran gratis berhasil dikonfirmasi!");
      }

      const orderUrl = reserveRes.magicToken
        ? `/acara/${eventSlug}/pesanan/${reserveRes.orderId}?t=${encodeURIComponent(
            reserveRes.magicToken
          )}`
        : `/acara/${eventSlug}/pesanan/${reserveRes.orderId}`;

      router.push(orderUrl);
    } catch {
      setError("Terjadi gangguan jaringan. Silakan coba lagi.");
      setIsSubmitting(false);
    }
  };

  if (tickets.length === 0) return null;

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-4 border-t border-current/15">
      {!currentMember ? (
        <div className="p-3 border border-current/20 flex items-center justify-between gap-2 text-xs">
          <span>Sudah menjadi member?</span>
          <Link
            href={loginReturnUrl}
            className="inline-flex items-center gap-1 font-bold underline"
          >
            <LogIn size={13} />
            <span>Masuk</span>
          </Link>
        </div>
      ) : (
        <div className="p-3 border border-emerald-600/30 bg-emerald-500/10 text-xs flex items-center gap-2">
          <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
          <span>
            Mendaftar sebagai member: <strong>{currentMember.full_name}</strong>
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-3 border border-red-600/40 bg-red-500/10 text-red-700 dark:text-red-300 text-xs flex items-start gap-2"
        >
          <AlertCircle size={14} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {tickets.length > 1 && (
        <div className="space-y-1.5">
          <label className="block font-mono text-[10px] uppercase tracking-wider font-bold">
            Pilih Kategori Tiket *
          </label>
          <select
            value={selectedTicketId}
            onChange={(e) => setSelectedTicketId(e.target.value)}
            className="w-full h-10 px-3 text-xs border border-current/30 bg-transparent"
          >
            {tickets.map((t) => (
              <option key={t.id} value={t.id} className="text-black">
                {t.name} — {t.price === 0 ? "Gratis" : `Rp${t.price.toLocaleString("id-ID")}`}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="space-y-2.5">
        <div>
          <label className="block text-[11px] font-bold mb-1">Nama Lengkap *</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Sesuai nama untuk tiket"
            className="w-full h-10 px-3 text-xs border border-current/30 bg-transparent"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold mb-1">Email *</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            className="w-full h-10 px-3 text-xs border border-current/30 bg-transparent"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold mb-1">Nomor WhatsApp *</label>
          <input
            type="tel"
            required
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="08xxxxxxxxxx"
            className="w-full h-10 px-3 text-xs border border-current/30 bg-transparent"
          />
        </div>
      </div>

      {/* Field tambahan profil membership bila checkbox ON dan peserta nonmember */}
      {isGuestEnroll && (
        <div className="p-3.5 border border-emerald-600/30 bg-emerald-500/5 space-y-2.5">
          <p className="text-[11px] font-bold flex items-center gap-1.5">
            <Sparkles size={13} /> Data Opsional Profil Membership
          </p>
          <input
            type="text"
            value={stageName}
            onChange={(e) => setStageName(e.target.value)}
            placeholder="Nama panggung (opsional)"
            className="w-full h-9 px-3 text-xs border border-current/25 bg-transparent"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="@instagram (opsional)"
              className="w-full h-9 px-3 text-xs border border-current/25 bg-transparent"
            />
            <input
              type="text"
              value={tiktok}
              onChange={(e) => setTiktok(e.target.value)}
              placeholder="@tiktok (opsional)"
              className="w-full h-9 px-3 text-xs border border-current/25 bg-transparent"
            />
          </div>
          <input
            type="text"
            value={profession}
            onChange={(e) => setProfession(e.target.value)}
            placeholder="Profesi / kesibukan (opsional)"
            className="w-full h-9 px-3 text-xs border border-current/25 bg-transparent"
          />
        </div>
      )}

      {/* Persetujuan terpisah */}
      <div className="space-y-2 text-[11px]">
        <label className="flex items-start gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={acceptedEventTerms}
            onChange={(e) => setAcceptedEventTerms(e.target.checked)}
            className="mt-0.5 cursor-pointer"
          />
          <span>Saya menyetujui syarat acara dan kebijakan pembatalan di halaman ini. *</span>
        </label>

        {isGuestEnroll && (
          <label className="flex items-start gap-2 cursor-pointer font-semibold">
            <input
              type="checkbox"
              checked={acceptedMembershipTerms}
              onChange={(e) => setAcceptedMembershipTerms(e.target.checked)}
              className="mt-0.5 cursor-pointer"
            />
            <span>
              Saya menyetujui aktivasi akun membership Panggung Kreator otomatis setelah pendaftaran terkonfirmasi. *
            </span>
          </label>
        )}

        <label className="flex items-start gap-2 cursor-pointer opacity-80">
          <input
            type="checkbox"
            checked={acceptedWaOptIn}
            onChange={(e) => setAcceptedWaOptIn(e.target.checked)}
            className="mt-0.5 cursor-pointer"
          />
          <span>Saya bersedia menerima informasi acara melalui WhatsApp (opsional).</span>
        </label>
      </div>

      {paymentLink && (
        <a
          href={paymentLink}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full text-center py-3 border border-emerald-600 text-emerald-700 dark:text-emerald-300 text-xs font-bold uppercase tracking-wider"
        >
          Buka Tautan Pembayaran QRIS
        </a>
      )}

      <button
        type="submit"
        disabled={isSubmitting || !selectedTicket}
        className="w-full py-4 px-5 bg-[#2c2c2c] text-white dark:bg-white dark:text-[#2c2c2c] text-xs font-bold uppercase tracking-[0.2em] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
      >
        {isSubmitting ? (
          <>
            <Loader2 size={14} className="animate-spin" />
            <span>Memproses...</span>
          </>
        ) : selectedTicket && selectedTicket.price === 0 ? (
          <span>Konfirmasi Pendaftaran Gratis</span>
        ) : (
          <span>
            Lanjut Bayar QRIS ({selectedTicket ? `Rp${selectedTicket.price.toLocaleString("id-ID")}` : ""})
          </span>
        )}
      </button>
    </form>
  );
}
