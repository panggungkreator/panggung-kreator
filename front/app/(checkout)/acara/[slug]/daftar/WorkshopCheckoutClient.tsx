"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Globe,
  Loader2,
  LogIn,
  LogOut,
  CheckCircle2,
  AlertCircle,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { formatWibSchedule } from "@/lib/events/catalog";
import type { PublicEventCatalogItem } from "@/lib/events/public-catalog";
import {
  calculateDynamicFee,
  type GlobalPaymentFeeSettings,
} from "@/lib/payments/fee-config";
import { MemberLoginModal } from "./MemberLoginModal";

function formatRupiah(amount: number): string {
  if (amount <= 0) return "Gratis";
  return `Rp${amount.toLocaleString("id-ID")}`;
}
import { createEventRegistrationDraftAction } from "@/lib/actions/event-registration-actions";
import { reserveAndCheckoutEventOrderAction } from "@/lib/actions/event-order-actions";
import {
  cleanSocialHandleInput,
  formatIndonesianPhone,
} from "@/app/(checkout)/registration/checkout-form";
import styles from "@/app/(checkout)/registration/checkout.module.css";

interface WorkshopCheckoutClientProps {
  event: PublicEventCatalogItem;
  initialSelectedTicketId?: string;
  globalFeeSettings?: GlobalPaymentFeeSettings;
  currentMember?: {
    id: string;
    full_name: string;
    email: string;
    whatsapp_number: string;
  } | null;
}

export function WorkshopCheckoutClient({
  event,
  initialSelectedTicketId,
  globalFeeSettings,
  currentMember,
}: WorkshopCheckoutClientProps) {
  const router = useRouter();
  const defaultTicket =
    event.tickets.find((t) => t.id === initialSelectedTicketId) ||
    event.tickets[0] ||
    null;

  const [selectedTicketId, setSelectedTicketId] = useState<string>(
    defaultTicket?.id || ""
  );
  const [fullName, setFullName] = useState(currentMember?.full_name || "");
  const [stageName, setStageName] = useState("");
  const [whatsapp, setWhatsapp] = useState(
    currentMember?.whatsapp_number
      ? formatIndonesianPhone(currentMember.whatsapp_number)
      : ""
  );
  const [email, setEmail] = useState(currentMember?.email || "");
  const [instagram, setInstagram] = useState("");
  const [tiktok, setTiktok] = useState("");
  const [profession, setProfession] = useState("");

  const [acceptedEventTerms, setAcceptedEventTerms] = useState(false);
  const [acceptedMembershipTerms, setAcceptedMembershipTerms] = useState(false);
  const [acceptedWaOptIn, setAcceptedWaOptIn] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSwitchingAccount, setIsSwitchingAccount] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [existingMemberDetected, setExistingMemberDetected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (currentMember) {
      setFullName(currentMember.full_name || "");
      setEmail(currentMember.email || "");
      setWhatsapp(
        currentMember.whatsapp_number
          ? formatIndonesianPhone(currentMember.whatsapp_number)
          : ""
      );
      setExistingMemberDetected(false);
      setError(null);
    }
  }, [currentMember]);

  const selectedTicket =
    event.tickets.find((t) => t.id === selectedTicketId) || null;
  const adminFeeAmount = selectedTicket
    ? calculateDynamicFee(selectedTicket.price, globalFeeSettings, selectedTicket)
        .feeAmount
    : 0;
  const totalAmount = selectedTicket
    ? selectedTicket.price + adminFeeAmount
    : 0;
  const isMembershipWorkshop = event.includesMembership;
  const isGuestEnroll = !currentMember && isMembershipWorkshop;
  const isOnline = event.deliveryMode === "online";

  const checkoutPath = `/acara/${event.slug}/daftar${
    selectedTicketId ? `?ticket=${encodeURIComponent(selectedTicketId)}` : ""
  }`;

  const handleSwitchAccount = async () => {
    if (isSwitchingAccount) return;
    setIsSwitchingAccount(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // Lanjutkan meski signOut gagal
    }
    setIsSwitchingAccount(false);
    router.refresh();
    setLoginModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || isSubmitting) return;

    setError(null);
    setExistingMemberDetected(false);
    setIsSubmitting(true);

    try {
      const draftRes = await createEventRegistrationDraftAction({
        eventSlug: event.slug,
        ticketTypeId: selectedTicket.id,
        expectedPrice: selectedTicket.price,
        expectedTermsVersion: "v1",
        full_name: currentMember ? currentMember.full_name : fullName,
        email: currentMember ? currentMember.email : email,
        whatsapp_number: currentMember?.whatsapp_number
          ? currentMember.whatsapp_number
          : whatsapp,
        stage_name: !currentMember && isMembershipWorkshop ? stageName : undefined,
        instagram_handle: !currentMember && isMembershipWorkshop ? instagram : undefined,
        tiktok_handle: !currentMember && isMembershipWorkshop ? tiktok : undefined,
        profession: !currentMember && profession ? profession : undefined,
        accepted_event_terms: acceptedEventTerms,
        accepted_membership_terms: isGuestEnroll
          ? acceptedMembershipTerms
          : false,
        accepted_wa_opt_in: isGuestEnroll ? acceptedWaOptIn : false,
      });

      if (!draftRes.success || !draftRes.registrationId) {
        const msg =
          draftRes.error || "Gagal memproses formulir pendaftaran.";
        if (draftRes.existingMemberDetected) {
          setExistingMemberDetected(true);
        } else {
          setError(msg);
          toast.error(msg);
        }
        setIsSubmitting(false);
        return;
      }

      const reserveRes = await reserveAndCheckoutEventOrderAction({
        registrationId: draftRes.registrationId,
      });

      if (!reserveRes.success || !reserveRes.orderId) {
        const msg = reserveRes.error || "Gagal mereservasi kursi.";
        setError(msg);
        toast.error(msg);
        setIsSubmitting(false);
        return;
      }

      if (reserveRes.paymentUrl) {
        toast.success(
          "Kursi berhasil direservasi! Silakan selesaikan pembayaran."
        );
      } else {
        toast.success("Pendaftaran gratis berhasil dikonfirmasi!");
      }

      const orderUrl = reserveRes.magicToken
        ? `/acara/${event.slug}/pesanan/${reserveRes.orderId}?t=${encodeURIComponent(
            reserveRes.magicToken
          )}`
        : `/acara/${event.slug}/pesanan/${reserveRes.orderId}`;

      router.push(orderUrl);
    } catch {
      setError("Terjadi gangguan jaringan. Silakan coba lagi.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        {/* Compact Top Bar (selaras dengan /registration, dengan identitas workshop) */}
        <header className={styles.topBar}>
          <div className={styles.topLeft}>
            <Link
              href={`/acara/${event.slug}`}
              aria-label={`Kembali ke detail ${event.title}`}
              className={styles.backBtn}
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--pk-gold-ink)]">
                Pendaftaran Workshop{isMembershipWorkshop ? " · Termasuk Membership" : ""}
              </p>
              <h1 className={styles.h1}>{event.title}</h1>
              <p className={styles.subtitle}>
                {formatWibSchedule(
                  event.eventDate,
                  event.startTime,
                  event.endTime
                )}{" "}
                · {event.location}
              </p>
            </div>
          </div>
        </header>

        {/* Main 2-Column Checkout Grid */}
        <div className={styles.grid}>
          {/* Left Column: Form */}
          <form
            id="workshop-checkout-form"
            onSubmit={handleSubmit}
            className="space-y-5 min-w-0"
          >
            {/* Status Member Bar */}
            {!currentMember ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--pk-ink)]/15 bg-[var(--pk-surface)] px-5 py-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--community-gold)]/20 text-[var(--pk-ink)]">
                    <UserCheck size={17} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--pk-ink)] leading-snug">
                      Sudah jadi member Panggung Kreator?
                    </p>
                    <p className="text-xs text-[var(--pk-ink-2)] mt-0.5">
                      Masuk agar data akunmu terisi otomatis.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLoginModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pk-ink)] px-4 py-2 text-xs font-bold text-[var(--pk-canvas)] transition-colors hover:bg-[var(--community-gold)] hover:text-[#0E0E10] cursor-pointer"
                >
                  <LogIn size={13} aria-hidden="true" />
                  <span>Masuk Member</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--pk-border)] bg-[var(--pk-surface)] px-4 py-3 text-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2
                    size={16}
                    className="shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <span className="truncate text-[var(--pk-ink-2)]">
                    Masuk sebagai{" "}
                    <strong className="text-[var(--pk-ink)]">
                      {currentMember.full_name}
                    </strong>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  disabled={isSwitchingAccount}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--pk-border)] bg-[var(--pk-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--pk-ink-2)] transition-colors hover:border-[var(--pk-ink)] hover:text-[var(--pk-ink)] disabled:opacity-60 cursor-pointer"
                >
                  {isSwitchingAccount ? (
                    <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <LogOut size={13} aria-hidden="true" />
                  )}
                  <span>Ganti akun</span>
                </button>
              </div>
            )}

            {existingMemberDetected && (
              <div
                role="alert"
                className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100"
              >
                <div className="flex items-start gap-2.5">
                  <UserCheck size={17} className="mt-0.5 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                  <div className="space-y-2.5">
                    <p className="font-semibold leading-snug">
                      Email atau nomor WhatsApp ini sudah terdaftar sebagai member.
                    </p>
                    <p className="text-xs leading-relaxed opacity-85">
                      Masuk dulu agar data akunmu langsung terpakai tanpa isi ulang dan tidak terjadi data ganda.
                    </p>
                    <div className="pt-0.5">
                      <button
                        type="button"
                        onClick={() => setLoginModalOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pk-ink)] px-4 py-1.5 text-xs font-bold text-[var(--pk-canvas)] transition-opacity hover:opacity-90 cursor-pointer"
                      >
                        <LogIn size={13} aria-hidden="true" />
                        <span>Masuk Member</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {/* Step 1: Ringkasan Member (jika sudah login) ATAU Form Informasi Personal */}
            <section
              className={`${styles.panel} ${styles.identityPanel}`}
              aria-labelledby="ws-identity-heading"
            >
              <h2 id="ws-identity-heading" className={styles.panelHeading}>
                <span aria-hidden="true">1</span>
                {currentMember
                  ? "Konfirmasi data member"
                  : isMembershipWorkshop
                    ? "Informasi personal & keanggotaan"
                    : "Informasi peserta"}
              </h2>

              {event.tickets.length > 1 && (
                <div className={styles.field}>
                  <label htmlFor="ws-checkout-ticket" className={styles.label}>
                    Pilih kategori tiket <span aria-hidden="true">*</span>
                  </label>
                  <select
                    id="ws-checkout-ticket"
                    value={selectedTicketId}
                    onChange={(e) => setSelectedTicketId(e.target.value)}
                    className={styles.input}
                  >
                    {event.tickets.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} — {formatRupiah(t.price)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {currentMember ? (
                <div className="space-y-4">
                  <dl className="divide-y divide-[var(--pk-border)] overflow-hidden rounded-2xl border border-[var(--pk-border)] bg-[var(--pk-bg)]">
                    <div className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                      <dt className="text-xs font-medium text-[var(--pk-ink-3)]">
                        Nama lengkap
                      </dt>
                      <dd className="text-sm font-bold text-[var(--pk-ink)] sm:text-right">
                        {currentMember.full_name}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                      <dt className="text-xs font-medium text-[var(--pk-ink-3)]">
                        Alamat email
                      </dt>
                      <dd className="text-sm font-semibold text-[var(--pk-ink)] break-all sm:text-right">
                        {currentMember.email}
                      </dd>
                    </div>
                    {currentMember.whatsapp_number && (
                      <div className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                        <dt className="text-xs font-medium text-[var(--pk-ink-3)]">
                          Nomor WhatsApp
                        </dt>
                        <dd className="text-sm font-semibold text-[var(--pk-ink)] tabular-nums sm:text-right">
                          {formatIndonesianPhone(currentMember.whatsapp_number)}
                        </dd>
                      </div>
                    )}
                  </dl>

                  {!currentMember.whatsapp_number && (
                    <div className={styles.field}>
                      <label htmlFor="ws-whatsapp" className={styles.label}>
                        Nomor WhatsApp <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="ws-whatsapp"
                        name="whatsapp"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        required
                        value={whatsapp}
                        onChange={(e) =>
                          setWhatsapp(formatIndonesianPhone(e.target.value))
                        }
                        placeholder="0812-3456-7890"
                        className={styles.input}
                      />
                    </div>
                  )}

                  <p className="text-xs text-[var(--pk-ink-3)] leading-relaxed">
                    Data diambil langsung dari akun member kamu. Cek ringkasan tiket lalu klik tombol pembayaran saat sudah siap.
                  </p>
                </div>
              ) : (
              <div className={styles.formGrid}>
                {/* Nama Lengkap */}
                <div className={styles.field}>
                  <label htmlFor="ws-fullName" className={styles.label}>
                    Nama lengkap <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="ws-fullName"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Sesuai identitas resmi"
                    className={styles.input}
                  />
                </div>

                {/* Nama Panggung (hanya jika workshop termasuk membership) */}
                {isMembershipWorkshop && (
                  <div className={styles.field}>
                    <label htmlFor="ws-stageName" className={styles.label}>
                      Nama panggung
                      <span className={styles.optional}>(Opsional)</span>
                    </label>
                    <input
                      id="ws-stageName"
                      name="stageName"
                      type="text"
                      autoComplete="nickname"
                      value={stageName}
                      onChange={(e) => setStageName(e.target.value)}
                      placeholder="Nama panggilan atau panggung"
                      className={styles.input}
                    />
                  </div>
                )}

                {/* Nomor WhatsApp / HP */}
                <div className={styles.field}>
                  <label htmlFor="ws-whatsapp" className={styles.label}>
                    {isMembershipWorkshop ? "Nomor WhatsApp" : "Nomor HP / WhatsApp"}{" "}
                    <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="ws-whatsapp"
                    name="whatsapp"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    value={whatsapp}
                    onChange={(e) =>
                      setWhatsapp(formatIndonesianPhone(e.target.value))
                    }
                    placeholder="0812-3456-7890"
                    className={styles.input}
                  />
                </div>

                {/* Email */}
                <div className={styles.field}>
                  <label htmlFor="ws-email" className={styles.label}>
                    Alamat email <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="ws-email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className={styles.input}
                  />
                </div>

                {/* Instagram & TikTok (hanya jika workshop termasuk membership) */}
                {isMembershipWorkshop && (
                  <>
                    <div className={styles.field}>
                      <label htmlFor="ws-instagram" className={styles.label}>
                        Akun Instagram
                        <span className={styles.optional}>(Opsional)</span>
                      </label>
                      <div className={styles.inputWrap}>
                        <span className={styles.inputPrefix} aria-hidden="true">
                          @
                        </span>
                        <input
                          id="ws-instagram"
                          name="instagram"
                          type="text"
                          autoComplete="off"
                          value={instagram}
                          onChange={(e) =>
                            setInstagram(cleanSocialHandleInput(e.target.value))
                          }
                          placeholder="username"
                          className={`${styles.input} ${styles.inputWithPrefix}`}
                        />
                      </div>
                    </div>

                    <div className={styles.field}>
                      <label htmlFor="ws-tiktok" className={styles.label}>
                        Akun TikTok
                        <span className={styles.optional}>(Opsional)</span>
                      </label>
                      <div className={styles.inputWrap}>
                        <span className={styles.inputPrefix} aria-hidden="true">
                          @
                        </span>
                        <input
                          id="ws-tiktok"
                          name="tiktok"
                          type="text"
                          autoComplete="off"
                          value={tiktok}
                          onChange={(e) =>
                            setTiktok(cleanSocialHandleInput(e.target.value))
                          }
                          placeholder="username"
                          className={`${styles.input} ${styles.inputWithPrefix}`}
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* Pekerjaan / Profesi saat ini (selalu ada, opsional) */}
                <div className={styles.field}>
                  <label htmlFor="ws-profession" className={styles.label}>
                    {isMembershipWorkshop ? "Profesi saat ini" : "Pekerjaan"}
                    <span className={styles.optional}>(Opsional)</span>
                  </label>
                  <input
                    id="ws-profession"
                    name="profession"
                    type="text"
                    autoComplete="organization-title"
                    value={profession}
                    onChange={(e) => setProfession(e.target.value)}
                    placeholder="Contoh: Mahasiswa / Karyawan"
                    className={styles.input}
                  />
                </div>
              </div>
              )}

              {/* Persetujuan */}
              <div className="space-y-3 border-t border-[var(--pk-border)] pt-5">
                <label className="flex items-start gap-3 text-sm text-[var(--pk-ink)] cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={acceptedEventTerms}
                    onChange={(e) => setAcceptedEventTerms(e.target.checked)}
                    className="mt-1 size-4 shrink-0 accent-[var(--pk-ink)] cursor-pointer"
                  />
                  <span>
                    Saya menyetujui ketentuan keikutsertaan dan jadwal acara{" "}
                    <strong>{event.title}</strong>. *
                  </span>
                </label>

                {isGuestEnroll && (
                  <>
                    <label className="flex items-start gap-3 text-sm text-[var(--pk-ink)] cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={acceptedMembershipTerms}
                        onChange={(e) =>
                          setAcceptedMembershipTerms(e.target.checked)
                        }
                        className="mt-1 size-4 shrink-0 accent-[var(--pk-ink)] cursor-pointer"
                      />
                      <span>
                        Saya menyetujui pendaftaran akun dan syarat keanggotaan
                        (membership) Panggung Kreator. *
                      </span>
                    </label>

                    <label className="flex items-start gap-3 text-sm text-[var(--pk-ink-2)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acceptedWaOptIn}
                        onChange={(e) => setAcceptedWaOptIn(e.target.checked)}
                        className="mt-1 size-4 shrink-0 accent-[var(--pk-ink)] cursor-pointer"
                      />
                      <span>
                        Saya bersedia menerima informasi jadwal kegiatan melalui
                        WhatsApp (opsional).
                      </span>
                    </label>
                  </>
                )}
              </div>
            </section>
          </form>

          {/* Right Column: Sticky Workshop Summary */}
          <aside className={styles.summaryCol} aria-label="Ringkasan pendaftaran">
            <div className={styles.summaryPanel}>
              {event.posterUrl && (
                <div className="overflow-hidden rounded-xl border border-[var(--pk-border)] bg-zinc-950 aspect-[4/1]">
                  <img
                    src={event.posterUrl}
                    alt={event.posterAlt || event.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <div className="space-y-3 border-b border-[var(--pk-border)] pb-5">
                <div className="space-y-1.5">
                  <span className="inline-block rounded-full bg-[var(--community-gold)] px-2.5 py-0.5 text-[11px] font-bold text-[#0E0E10]">
                    {isMembershipWorkshop
                      ? "Workshop + Membership"
                      : "Workshop"}
                  </span>
                  <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold leading-snug text-[var(--pk-ink)]">
                    {event.title}
                  </h2>
                </div>
                <div className="space-y-2.5 pt-1 text-[13px] leading-snug text-[var(--pk-ink-2)]">
                  <p className="flex items-start gap-2.5 tabular-nums">
                    <Calendar
                      size={14}
                      className="mt-0.5 shrink-0 text-[var(--pk-ink-3)]"
                      aria-hidden="true"
                    />
                    <span>
                      {formatWibSchedule(
                        event.eventDate,
                        event.startTime,
                        event.endTime
                      )}
                    </span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    {isOnline ? (
                      <Globe
                        size={14}
                        className="mt-0.5 shrink-0 text-[var(--pk-ink-3)]"
                        aria-hidden="true"
                      />
                    ) : (
                      <MapPin
                        size={14}
                        className="mt-0.5 shrink-0 text-[var(--pk-ink-3)]"
                        aria-hidden="true"
                      />
                    )}
                    <span>{event.location}</span>
                  </p>
                </div>
              </div>

              {selectedTicket && (
                <div className="space-y-2.5 text-sm tabular-nums">
                  <div className="flex items-center justify-between text-[var(--pk-ink-2)]">
                    <span>Tiket ({selectedTicket.name})</span>
                    <span className="font-semibold text-[var(--pk-ink)]">
                      {formatRupiah(selectedTicket.price)}
                    </span>
                  </div>
                  {selectedTicket.price > 0 && (
                    <div className="flex items-center justify-between text-[var(--pk-ink-2)]">
                      <span>Biaya admin</span>
                      <span className="font-semibold text-[var(--pk-ink)]">
                        {formatRupiah(adminFeeAmount)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between border-t border-[var(--pk-border)] pt-3 text-base font-extrabold text-[var(--pk-ink)]">
                    <span>Total</span>
                    <span className="font-[family-name:var(--font-display)] text-xl">
                      {formatRupiah(totalAmount)}
                    </span>
                  </div>
                </div>
              )}

              <button
                type="submit"
                form="workshop-checkout-form"
                disabled={isSubmitting || !selectedTicket}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[var(--pk-ink)] px-5 py-3 text-sm font-bold text-[var(--pk-canvas)] transition-colors hover:bg-[var(--community-gold)] hover:text-[#0E0E10] disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                    <span>Memproses...</span>
                  </>
                ) : selectedTicket && selectedTicket.price === 0 ? (
                  <span>Konfirmasi Pendaftaran</span>
                ) : (
                  <span>Lanjut ke Pembayaran</span>
                )}
              </button>
            </div>
          </aside>
        </div>
      </div>

      <MemberLoginModal
        open={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onLoginSuccess={() => {
          setLoginModalOpen(false);
          router.refresh();
        }}
        redirectTo={checkoutPath}
      />
    </div>
  );
}
