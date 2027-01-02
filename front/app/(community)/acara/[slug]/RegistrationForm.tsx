"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, LogIn, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import type { PublicTicketType } from "@/lib/events/public-catalog";
import { createEventRegistrationDraftAction } from "@/lib/actions/event-registration-actions";
import { reserveAndCheckoutEventOrderAction } from "@/lib/actions/event-order-actions";
import s from "./detail.module.css";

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
      });

      if (!reserveRes.success || !reserveRes.orderId) {
        setError(reserveRes.error || "Gagal mereservasi kursi.");
        toast.error(reserveRes.error || "Gagal mereservasi kursi.");
        setIsSubmitting(false);
        return;
      }

      if (reserveRes.paymentUrl) {
        setPaymentLink(reserveRes.paymentUrl);
        toast.success(
          "Kursi berhasil direservasi! Silakan selesaikan pembayaran QRIS."
        );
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
    <form onSubmit={handleSubmit} className={s.form}>
      {!currentMember ? (
        <div className={s.memberBar}>
          <span>Sudah menjadi member?</span>
          <Link href={loginReturnUrl} className={s.loginLink}>
            <LogIn size={14} aria-hidden="true" />
            <span>Masuk</span>
          </Link>
        </div>
      ) : (
        <div className={`${s.memberBar} ${s.memberBarLogged}`}>
          <CheckCircle2 size={15} aria-hidden="true" />
          <span>
            Mendaftar sebagai <strong>{currentMember.full_name}</strong>
          </span>
        </div>
      )}

      {error && (
        <div role="alert" className={s.alertError}>
          <AlertCircle size={15} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {tickets.length > 1 && (
        <div className={s.field}>
          <label htmlFor="event-ticket-select" className={s.label}>
            Pilih kategori tiket *
          </label>
          <select
            id="event-ticket-select"
            value={selectedTicketId}
            onChange={(e) => setSelectedTicketId(e.target.value)}
            className={s.select}
          >
            {tickets.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} —{" "}
                {t.price === 0
                  ? "Gratis"
                  : `Rp${t.price.toLocaleString("id-ID")}`}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className={s.fieldGroup}>
        <div className={s.field}>
          <label htmlFor="event-full-name" className={s.label}>
            Nama lengkap *
          </label>
          <input
            id="event-full-name"
            type="text"
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Sesuai nama untuk tiket"
            className={s.input}
          />
        </div>
        <div className={s.field}>
          <label htmlFor="event-email" className={s.label}>
            Email *
          </label>
          <input
            id="event-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            className={s.input}
          />
        </div>
        <div className={s.field}>
          <label htmlFor="event-whatsapp" className={s.label}>
            Nomor WhatsApp *
          </label>
          <input
            id="event-whatsapp"
            type="tel"
            required
            autoComplete="tel"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="08xxxxxxxxxx"
            className={s.input}
          />
        </div>
      </div>

      {/* Field tambahan profil membership bila checkbox ON dan peserta nonmember */}
      {isGuestEnroll && (
        <div className={s.optionalGroup}>
          <p className={s.optionalTitle}>Profil membership (opsional)</p>
          <p className={s.optionalHint}>
            Dapat dilengkapi sekarang atau nanti di portal member.
          </p>
          <input
            type="text"
            aria-label="Nama panggung (opsional)"
            value={stageName}
            onChange={(e) => setStageName(e.target.value)}
            placeholder="Nama panggung"
            className={s.input}
          />
          <div className={s.twoColInputs}>
            <input
              type="text"
              aria-label="Instagram (opsional)"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="@instagram"
              className={s.input}
            />
            <input
              type="text"
              aria-label="TikTok (opsional)"
              value={tiktok}
              onChange={(e) => setTiktok(e.target.value)}
              placeholder="@tiktok"
              className={s.input}
            />
          </div>
          <input
            type="text"
            aria-label="Profesi atau kesibukan (opsional)"
            value={profession}
            onChange={(e) => setProfession(e.target.value)}
            placeholder="Profesi / kesibukan"
            className={s.input}
          />
        </div>
      )}

      {/* Persetujuan terpisah */}
      <div className={s.checkboxGroup}>
        <label className={s.checkboxLabel}>
          <input
            type="checkbox"
            checked={acceptedEventTerms}
            onChange={(e) => setAcceptedEventTerms(e.target.checked)}
            className={s.checkboxInput}
          />
          <span>
            Saya menyetujui syarat acara dan kebijakan pembatalan di halaman
            ini. *
          </span>
        </label>

        {isGuestEnroll && (
          <label className={`${s.checkboxLabel} ${s.checkboxLabelStrong}`}>
            <input
              type="checkbox"
              checked={acceptedMembershipTerms}
              onChange={(e) => setAcceptedMembershipTerms(e.target.checked)}
              className={s.checkboxInput}
            />
            <span>
              Saya menyetujui aktivasi akun membership Panggung Kreator otomatis
              setelah pendaftaran terkonfirmasi. *
            </span>
          </label>
        )}

        <label className={s.checkboxLabel}>
          <input
            type="checkbox"
            checked={acceptedWaOptIn}
            onChange={(e) => setAcceptedWaOptIn(e.target.checked)}
            className={s.checkboxInput}
          />
          <span>
            Saya bersedia menerima informasi acara melalui WhatsApp (opsional).
          </span>
        </label>
      </div>

      {paymentLink && (
        <a
          href={paymentLink}
          target="_blank"
          rel="noopener noreferrer"
          className={s.paymentLinkBtn}
        >
          Buka tautan pembayaran QRIS
        </a>
      )}

      <button
        type="submit"
        disabled={isSubmitting || !selectedTicket}
        className={s.ctaButton}
      >
        {isSubmitting ? (
          <>
            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
            <span>Memproses...</span>
          </>
        ) : selectedTicket && selectedTicket.price === 0 ? (
          <span>Konfirmasi pendaftaran gratis</span>
        ) : (
          <span>
            Lanjut bayar QRIS (
            {selectedTicket
              ? `Rp${selectedTicket.price.toLocaleString("id-ID")}`
              : ""}
            )
          </span>
        )}
      </button>
    </form>
  );
}
