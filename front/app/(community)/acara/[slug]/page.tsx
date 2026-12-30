import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  Calendar,
  Globe,
  MapPin,
  Check,
  Sparkles,
  ShieldCheck,
  HelpCircle,
  Lock,
} from "lucide-react";
import { publicPageMetadata } from "@/lib/seo";
import {
  formatRupiah,
  formatWibSchedule,
  getPublicEventBySlug,
  resolvePublicRegistrationState,
} from "@/lib/events/public-catalog";
import { createClient } from "@/lib/supabase/server";
import { getPublicPagesVisibilitySettingsAction } from "@/lib/actions/settings-actions";
import { PageUnavailableNotice } from "@/components/community/PageUnavailableNotice";
import { WorkshopFormattedText } from "@/components/WorkshopFormattedText";
import { mergeWorkshopText, workshopExcerpt } from "@/lib/events/workshop-details";
import { RegistrationForm } from "./RegistrationForm";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }> | { slug: string };
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await getPublicEventBySlug(slug);
  if (!event) {
    return {
      title: "Acara Tidak Ditemukan | Panggung Kreator",
      robots: { index: false, follow: false },
    };
  }

  return publicPageMetadata(
    `/acara/${event.slug}`,
    event.title,
    workshopExcerpt(event.summary || event.fullDescription || `Detail acara ${event.title} dari Panggung Kreator.`)
  );
}

const AUDIENCE_LABEL: Record<string, string> = {
  public: "Terbuka untuk Umum",
  member: "Khusus Member",
  invite: "Khusus Undangan",
};

export default async function AcaraDetailPublicPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }> | { slug: string };
  searchParams?: Promise<{ ticket?: string }> | { ticket?: string };
}) {
  const pageSettings = await getPublicPagesVisibilitySettingsAction();
  if (!pageSettings.page_acara_enabled) {
    return (
      <PageUnavailableNotice
        pageTitle="Acara"
        message={pageSettings.unavailable_message}
      />
    );
  }

  const { slug } = await params;
  const sp = searchParams ? await searchParams : {};
  const initialSelectedTicketId = typeof sp?.ticket === "string" ? sp.ticket : undefined;
  const event = await getPublicEventBySlug(slug);

  if (!event) {
    notFound();
  }
  const description = mergeWorkshopText(event.summary ?? "", event.fullDescription ?? "", event.workshopText);

  let currentMember: {
    id: string;
    full_name: string;
    email: string;
    whatsapp_number: string;
  } | null = null;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data: m } = await supabase
        .from("members")
        .select("id, full_name, email, whatsapp_number")
        .eq("id", user.id)
        .maybeSingle();
      if (m) {
        currentMember = {
          id: m.id,
          full_name: m.full_name || "",
          email: m.email || user.email || "",
          whatsapp_number: m.whatsapp_number || "",
        };
      }
    }
  } catch {
    // ignore session check errors on public page
  }

  const regState = resolvePublicRegistrationState({
    status: event.status,
    allow_public_checkout: event.allowPublicCheckout,
    registration_opens_at: event.registrationOpensAt,
    registration_closes_at: event.registrationClosesAt,
  });

  const minPrice =
    event.tickets.length > 0
      ? Math.min(...event.tickets.map((t) => t.price))
      : 0;

  return (
    <div className="bg-white dark:bg-[#2c2c2c] text-[#2c2c2c] dark:text-white min-h-screen">
      {/* Breadcrumb bar */}
      <div className="border-b border-current/15 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <Link
            href="/acara"
            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] font-bold hover:underline"
          >
            <ArrowLeft size={14} />
            <span>Semua Acara</span>
          </Link>
          <span className="px-2.5 py-1 bg-[#ffe78a] text-black font-mono text-[11px] font-bold uppercase tracking-wider">
            {regState.badgeLabel}
          </span>
        </div>
      </div>

      {/* Main Content */}
      <article className="max-w-7xl mx-auto px-6 py-10 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left Column: Poster & Narrative */}
        <div className="lg:col-span-8 space-y-10">
          {/* Poster */}
          {event.posterUrl && (
            <div className="border border-current/20 bg-zinc-100 dark:bg-zinc-800 aspect-video overflow-hidden">
              <img
                src={event.posterUrl}
                alt={event.posterAlt || event.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Header info */}
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider">
              <span className="px-2.5 py-1 border border-current/30 font-bold">
                {event.eventType.replace(/_/g, " ")}
              </span>
              <span className="px-2.5 py-1 border border-current/30 inline-flex items-center gap-1">
                {event.deliveryMode === "online" ? (
                  <>
                    <Globe size={12} /> Kelas Online
                  </>
                ) : (
                  <>
                    <MapPin size={12} /> Tatap Muka (Offline)
                  </>
                )}
              </span>
              {event.includesMembership && (
                <span className="px-2.5 py-1 bg-emerald-600 text-white font-bold inline-flex items-center gap-1">
                  <Sparkles size={12} /> Termasuk Membership
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-[1.08]">
              {event.title}
            </h1>

          </header>

          {/* Schedule & Location Box */}
          <section className="grid grid-cols-1 sm:grid-cols-2 border border-current/20 divide-y sm:divide-y-0 sm:divide-x divide-current/20">
            <div className="p-5 space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-60 flex items-center gap-1.5">
                <Calendar size={12} /> Jadwal (WIB)
              </p>
              <p className="text-sm font-bold">
                {formatWibSchedule(event.eventDate, event.startTime, event.endTime)}
              </p>
            </div>
            <div className="p-5 space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-60 flex items-center gap-1.5">
                {event.deliveryMode === "online" ? (
                  <>
                    <Globe size={12} /> Platform
                  </>
                ) : (
                  <>
                    <MapPin size={12} /> Lokasi
                  </>
                )}
              </p>
              <p className="text-sm font-bold">{event.location}</p>
              {event.deliveryMode === "offline" && event.locationInstructions && (
                <WorkshopFormattedText text={event.locationInstructions} html={event.workshopText?.locationHtml} className="text-xs opacity-75" />
              )}
              {event.googleMapsUrl && (
                <a href={event.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-4">
                  <MapPin size={13} aria-hidden="true" /> Buka di Google Maps
                </a>
              )}
              {event.deliveryMode === "online" && (
                <p className="text-xs opacity-75">
                  Tautan rapat privat akan dikirimkan hanya kepada peserta yang terkonfirmasi.
                </p>
              )}
            </div>
          </section>

          {/* Benefits */}
          {event.benefits.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-mono text-xs uppercase tracking-[0.22em] font-bold">
                Apa yang Akan Anda Dapatkan
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {event.benefits.map((benefit, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 p-3.5 border border-current/15 text-sm"
                  >
                    <Check size={16} className="shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Full Description */}
          {description.text && (
            <section className="space-y-3">
              <h2 className="font-mono text-xs uppercase tracking-[0.22em] font-bold">
                Tentang Acara Ini
              </h2>
              <WorkshopFormattedText
                text={description.text}
                html={description.html}
                className="text-sm sm:text-base leading-relaxed opacity-85"
              />
            </section>
          )}

          {/* Speakers */}
          {event.speakers.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-mono text-xs uppercase tracking-[0.22em] font-bold">
                Pembicara & Mentor
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {event.speakers.map((speaker, idx) => (
                  <div
                    key={idx}
                    className="p-5 border border-current/20 flex items-start gap-4"
                  >
                    {speaker.photo_url ? (
                      <img
                        src={speaker.photo_url}
                        alt={speaker.name}
                        className="w-14 h-14 object-cover border border-current/20 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 border border-current/20 bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center font-mono font-bold text-lg shrink-0">
                        {speaker.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="space-y-1 min-w-0">
                      <h3 className="font-bold text-sm">{speaker.name}</h3>
                      <p className="font-mono text-[11px] opacity-70">{speaker.role}</p>
                      {speaker.bio && (
                        <p className="text-xs opacity-80 leading-relaxed pt-1">
                          {speaker.bio}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Refund Policy & Support Contact */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-current/15">
            {event.refundPolicy && (
              <div className="p-4 border border-current/15 space-y-1.5">
                <h3 className="font-mono text-[11px] uppercase tracking-wider font-bold flex items-center gap-1.5">
                  <ShieldCheck size={14} /> Kebijakan Batal & Refund
                </h3>
                <p className="text-xs opacity-80 leading-relaxed">
                  {event.refundPolicy}
                </p>
              </div>
            )}
            {event.supportContact && (
              <div className="p-4 border border-current/15 space-y-1.5">
                <h3 className="font-mono text-[11px] uppercase tracking-wider font-bold flex items-center gap-1.5">
                  <HelpCircle size={14} /> Kontak Bantuan
                </h3>
                <p className="text-xs opacity-80 break-words">
                  {event.supportContact}
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Ticket Card (non-overlapping on mobile) */}
        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-28 border border-[#2c2c2c] dark:border-white p-6 space-y-6 bg-white dark:bg-[#2c2c2c]">
            <div className="flex items-baseline justify-between border-b border-current/15 pb-4">
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.2em] opacity-60">
                  Harga Tiket
                </span>
                <p className="text-2xl font-black font-mono mt-0.5">
                  {formatRupiah(minPrice)}
                </p>
              </div>
              <span className="font-mono text-[11px] opacity-70">
                Kapasitas {event.capacity} kursi
              </span>
            </div>

            {/* Membership Notice */}
            {event.includesMembership ? (
              <div className="p-3.5 border border-emerald-600/40 bg-emerald-500/10 text-xs space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <Sparkles size={13} /> Termasuk Membership
                </p>
                <p className="opacity-85">
                  Peserta nonmember otomatis menjadi member Panggung Kreator setelah pendaftaran terkonfirmasi (dengan persetujuan syarat akun).
                </p>
              </div>
            ) : (
              <div className="p-3 border border-current/15 text-xs opacity-80">
                Kelas ini tidak termasuk membership.
              </div>
            )}

            {/* Ticket Categories */}
            <div className="space-y-2.5">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.2em] font-bold">
                Kategori Tiket
              </h2>
              {event.tickets.length === 0 ? (
                <p className="text-xs opacity-70">Kategori tiket belum tersedia.</p>
              ) : (
                <div className="space-y-2">
                  {event.tickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      className="p-3.5 border border-current/20 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{ticket.name}</p>
                        <p className="text-[11px] font-mono opacity-70">
                          {AUDIENCE_LABEL[ticket.audience] || ticket.audience} · Kuota {ticket.quota}
                        </p>
                      </div>
                      <span className="font-mono font-bold text-sm shrink-0">
                        {formatRupiah(ticket.price)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* CTA / Formulir Pendaftaran */}
            {regState.canRegister ? (
              <RegistrationForm
                eventSlug={event.slug}
                termsVersion="v1"
                includesMembership={event.includesMembership}
                tickets={event.tickets}
                initialSelectedTicketId={initialSelectedTicketId}
                currentMember={currentMember}
              />
            ) : (
              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  disabled
                  className="w-full py-4 px-5 bg-[#2c2c2c] text-white dark:bg-white dark:text-[#2c2c2c] text-xs font-bold uppercase tracking-[0.2em] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Lock size={14} />
                  <span>{regState.ctaLabel}</span>
                </button>
                {regState.reason && (
                  <p className="text-[11px] opacity-75 text-center leading-relaxed">
                    {regState.reason}
                  </p>
                )}
              </div>
            )}
          </div>
        </aside>
      </article>
    </div>
  );
}
