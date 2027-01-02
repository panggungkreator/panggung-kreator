import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Globe,
  MapPin,
  Check,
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
import { getPublicPagesVisibilitySettingsAction } from "@/lib/actions/settings-actions";
import { PageUnavailableNotice } from "@/components/community/PageUnavailableNotice";
import { WorkshopFormattedText } from "@/components/WorkshopFormattedText";
import {
  buildWhatsappRegistrationUrl,
  mergeWorkshopText,
  workshopExcerpt,
} from "@/lib/events/workshop-details";
import { MobileTicketDock } from "./MobileTicketDock";
import s from "./detail.module.css";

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
    workshopExcerpt(
      event.summary ||
        event.fullDescription ||
        `Detail acara ${event.title} dari Panggung Kreator.`
    )
  );
}

const AUDIENCE_LABEL: Record<string, string> = {
  public: "Terbuka untuk umum",
  member: "Khusus member",
  invite: "Khusus undangan",
};

function formatEventTypeLabel(raw: string): string {
  const cleaned = raw.replace(/_/g, " ").trim();
  if (!cleaned) return "Acara";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
}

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
  const initialSelectedTicketId =
    typeof sp?.ticket === "string" ? sp.ticket : undefined;
  const event = await getPublicEventBySlug(slug);

  if (!event) {
    notFound();
  }

  const description = mergeWorkshopText(
    event.summary ?? "",
    event.fullDescription ?? "",
    event.workshopText
  );

  const regState = resolvePublicRegistrationState({
    status: event.status,
    allow_public_checkout: event.allowPublicCheckout,
    registration_opens_at: event.registrationOpensAt,
    registration_closes_at: event.registrationClosesAt,
  });

  const statusTone = regState.canRegister
    ? "open"
    : regState.badgeLabel === "Segera Dibuka" ||
        regState.badgeLabel === "Belum Dibuka"
      ? "soon"
      : "closed";

  const minPrice =
    event.tickets.length > 0
      ? Math.min(...event.tickets.map((t) => t.price))
      : 0;

  const isOnline = event.deliveryMode === "online";
  const isManualMode = event.paymentMode === "manual";
  const hidePrice =
    isManualMode && (Boolean(event.priceTbd) || minPrice <= 0);
  const supportWaUrl = event.supportContact
    ? buildWhatsappRegistrationUrl(event.supportContact, event.title)
    : null;
  const manualContactPhone =
    event.manualContactWhatsapp || event.supportContact || null;
  const manualWaUrl =
    isManualMode && manualContactPhone
      ? buildWhatsappRegistrationUrl(manualContactPhone, event.title)
      : null;

  const registerHref = `/acara/${event.slug}/daftar${
    initialSelectedTicketId ? `?ticket=${encodeURIComponent(initialSelectedTicketId)}` : ""
  }`;

  return (
    <div className={s.page}>
      <article className={s.wrap}>
        <nav aria-label="Navigasi acara" className={s.backRow}>
          <Link href="/acara" className={s.backLink}>
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Semua acara</span>
          </Link>
        </nav>

        {/* Poster di bawah tombol kembali */}
        {event.posterUrl && (
          <figure className={s.posterStage}>
            <img
              src={event.posterUrl}
              alt={event.posterAlt || event.title}
              fetchPriority="high"
              className={s.posterImg}
            />
          </figure>
        )}

        <div className={s.grid}>
          {/* Kolom Kiri: Detail Editorial */}
          <div className={s.main}>
            <header className={s.header}>
              <div className={s.tags}>
                <span className={s.tag} data-tone={statusTone}>
                  {regState.badgeLabel}
                </span>
                <span className={s.tag}>
                  {formatEventTypeLabel(event.eventType)}
                </span>
                <span
                  className={s.tag}
                  data-tone={isOnline ? "online" : undefined}
                >
                  {isOnline ? (
                    <>
                      <Globe size={13} aria-hidden="true" /> Kelas online
                    </>
                  ) : (
                    <>
                      <MapPin size={13} aria-hidden="true" /> Tatap muka
                    </>
                  )}
                </span>
                {event.includesMembership && (
                  <span className={s.tag}>Termasuk membership</span>
                )}
              </div>

              <h1 className={s.title}>{event.title}</h1>
            </header>

            {/* Jadwal & Lokasi (di atas Tentang Acara Ini) */}
            <section className={s.factsCard} aria-label="Jadwal dan lokasi">
              <div className={s.factItem}>
                <Calendar
                  size={18}
                  strokeWidth={1.6}
                  className={s.factIcon}
                  aria-hidden="true"
                />
                <div className={s.factContent}>
                  <span className={s.factLabel}>Jadwal (WIB)</span>
                  <time className={s.factValue} dateTime={event.eventDate}>
                    {formatWibSchedule(
                      event.eventDate,
                      event.startTime,
                      event.endTime
                    )}
                  </time>
                </div>
              </div>

              <div className={s.factItem}>
                {isOnline ? (
                  <Globe
                    size={18}
                    strokeWidth={1.6}
                    className={s.factIcon}
                    aria-hidden="true"
                  />
                ) : (
                  <MapPin
                    size={18}
                    strokeWidth={1.6}
                    className={s.factIcon}
                    aria-hidden="true"
                  />
                )}
                <div className={s.factContent}>
                  <span className={s.factLabel}>
                    {isOnline ? "Platform" : "Lokasi"}
                  </span>
                  <p className={s.factValue}>{event.location}</p>
                  {!isOnline && event.locationInstructions && (
                    <WorkshopFormattedText
                      text={event.locationInstructions}
                      html={event.workshopText?.locationHtml}
                      className={s.factNote}
                    />
                  )}
                  {event.googleMapsUrl && (
                    <a
                      href={event.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={s.mapLink}
                    >
                      <MapPin size={14} aria-hidden="true" /> Buka di Google Maps
                    </a>
                  )}
                  {isOnline && (
                    <p className={s.factNote}>
                      Tautan rapat privat akan dikirimkan hanya kepada peserta
                      yang terkonfirmasi.
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Manfaat */}
            {event.benefits.length > 0 && (
              <section className={s.section}>
                <div className={s.sectionHeadingRow}>
                  <span className={s.sectionAccent} aria-hidden="true" />
                  <h2 className={s.sectionTitle}>Yang akan kamu dapatkan</h2>
                </div>
                <ul className={s.benefitList}>
                  {event.benefits.map((benefit, idx) => (
                    <li key={idx} className={s.benefitItem}>
                      <Check
                        size={17}
                        className={s.benefitIcon}
                        aria-hidden="true"
                      />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Deskripsi Lengkap */}
            {description.text && (
              <section className={s.section}>
                <div className={s.sectionHeadingRow}>
                  <span className={s.sectionAccent} aria-hidden="true" />
                  <h2 className={s.sectionTitle}>Tentang acara ini</h2>
                </div>
                <WorkshopFormattedText
                  text={description.text}
                  html={description.html}
                  className={s.prose}
                />
              </section>
            )}

            {/* Pembicara & Mentor (flex horizontal dengan foto portrait lebih tinggi) */}
            {event.speakers.length > 0 && (
              <section className={s.section}>
                <div className={s.sectionHeadingRow}>
                  <span className={s.sectionAccent} aria-hidden="true" />
                  <h2 className={s.sectionTitle}>Pembicara &amp; mentor</h2>
                  <span className={s.countBadge}>{event.speakers.length}</span>
                </div>
                <div className={s.speakerList}>
                  {event.speakers.map((speaker, idx) => (
                    <div key={idx} className={s.speakerCard}>
                      {speaker.photo_url ? (
                        <img
                          src={speaker.photo_url}
                          alt={speaker.name}
                          className={s.speakerPhoto}
                        />
                      ) : (
                        <div className={s.speakerInitial} aria-hidden="true">
                          {speaker.name
                            .trim()
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((part) => part.charAt(0).toUpperCase())
                            .join("")}
                        </div>
                      )}
                      <div className={s.speakerInfo}>
                        <span className={s.speakerKicker}>Pembicara</span>
                        <h3 className={s.speakerName}>{speaker.name}</h3>
                        {speaker.role && (
                          <p className={s.speakerRole}>{speaker.role}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Kebijakan & Kontak Bantuan (lebih jelas & kontras) */}
            {(event.refundPolicy || event.supportContact) && (
              <section className={s.supportSection} aria-label="Informasi tambahan">
                {event.supportContact && (
                  <div className={s.supportCard}>
                    <div className={s.supportLeft}>
                      <div className={s.supportIconBox} aria-hidden="true">
                        <HelpCircle size={18} />
                      </div>
                      <div className={s.supportMeta}>
                        <span className={s.supportLabel}>Kontak Bantuan</span>
                        <p className={s.supportValue}>{event.supportContact}</p>
                        <p className={s.supportHint}>
                          Punya pertanyaan soal pendaftaran atau acara? Hubungi admin kami.
                        </p>
                      </div>
                    </div>
                    {supportWaUrl && (
                      <a
                        href={supportWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={s.supportWaBtn}
                      >
                        Chat WhatsApp
                      </a>
                    )}
                  </div>
                )}
                {event.refundPolicy && (
                  <div className={s.refundCard}>
                    <h3 className={s.metaHeading}>
                      <ShieldCheck size={15} aria-hidden="true" /> Kebijakan
                      batal &amp; refund
                    </h3>
                    <p className={s.metaText}>{event.refundPolicy}</p>
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Kolom Kanan (Desktop Sticky) + Bottom Bar & Sheet (Mobile) */}
          <MobileTicketDock
            priceLabel={hidePrice ? "Via WhatsApp" : formatRupiah(minPrice)}
            subLabel={
              hidePrice
                ? "Info & Pendaftaran"
                : event.unlimitedQuota
                  ? "Kuota terbuka"
                  : `Kapasitas ${event.capacity} kursi`
            }
            ctaLabel={regState.ctaLabel}
            canRegister={regState.canRegister}
            registerHref={registerHref}
            isManualWhatsapp={isManualMode}
            manualWaUrl={manualWaUrl}
          >
            <div className={s.ticketPanel}>
              <div className={s.priceHeader}>
                <div>
                  <span className={s.priceLabel}>
                    {hidePrice ? "Info & pendaftaran" : "Harga tiket"}
                  </span>
                  <p className={s.priceAmount}>
                    {hidePrice ? "Via WhatsApp" : formatRupiah(minPrice)}
                  </p>
                </div>
                <span className={s.quotaText}>
                  {event.unlimitedQuota
                    ? "Kuota terbuka"
                    : `Kapasitas ${event.capacity} kursi`}
                </span>
              </div>

              <div className={s.ticketPanelBody}>
                {event.includesMembership ? (
                  <div className={s.membershipNote}>
                    <p className={s.membershipTitle}>Termasuk membership</p>
                    <p className={s.membershipBody}>
                      Peserta nonmember otomatis menjadi member Panggung Kreator
                      setelah pendaftaran terkonfirmasi (dengan persetujuan
                      syarat akun).
                    </p>
                  </div>
                ) : (
                  <p className={s.plainNote}>
                    Kelas ini tidak termasuk membership.
                  </p>
                )}

                {!hidePrice && (
                  <div className={s.ticketGroup}>
                    <h2 className={s.ticketGroupTitle}>Kategori tiket</h2>
                    {event.tickets.length === 0 ? (
                      <p className={s.plainNote}>
                        Kategori tiket belum tersedia.
                      </p>
                    ) : (
                      <div className={s.ticketList}>
                        {event.tickets.map((ticket) => (
                          <div key={ticket.id} className={s.ticketRow}>
                            <div className={s.ticketMeta}>
                              <p className={s.ticketName}>{ticket.name}</p>
                              <p className={s.ticketSub}>
                                {AUDIENCE_LABEL[ticket.audience] ||
                                  ticket.audience}
                                {!event.unlimitedQuota &&
                                  ` · Kuota ${ticket.quota}`}
                              </p>
                            </div>
                            <span className={s.ticketPrice}>
                              {formatRupiah(ticket.price)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* CTA / Formulir Pendaftaran */}
                {isManualMode ? (
                  <div className={s.manualInfo}>
                    <span className={s.manualLabel}>
                      Info lebih lanjut &amp; pendaftaran
                    </span>
                    <p className={s.manualName}>
                      {event.manualContactName || "Admin Panggung Kreator"}
                    </p>
                    {manualContactPhone && (
                      <p className={s.manualPhone}>{manualContactPhone}</p>
                    )}
                    {manualWaUrl ? (
                      <a
                        href={manualWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${s.ctaButton} mt-3`}
                      >
                        <span>Info Lebih Lanjut via WhatsApp</span>
                        <ArrowRight size={16} aria-hidden="true" />
                      </a>
                    ) : (
                      <p className={s.ctaReason}>
                        Nomor WhatsApp penanggung jawab belum diatur.
                      </p>
                    )}
                  </div>
                ) : regState.canRegister ? (
                  <Link href={registerHref} className={s.ctaButton}>
                    <span>{regState.ctaLabel}</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                ) : (
                  <div>
                    <button type="button" disabled className={s.ctaButton}>
                      <Lock size={15} aria-hidden="true" />
                      <span>{regState.ctaLabel}</span>
                    </button>
                    {regState.reason && (
                      <p className={s.ctaReason}>{regState.reason}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </MobileTicketDock>
        </div>
      </article>
    </div>
  );
}
