import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  formatWibSchedule,
  isEventQuotaFull,
  resolveEventPricingSummary,
  resolvePublicRegistrationState,
  type PublicEventCatalogItem,
} from "@/lib/events/public-catalog";
import type { HomeAgendaState } from "@/lib/events/home-agenda";
import styles from "./home.module.css";

interface AdaptiveAgendaSectionProps {
  agenda: HomeAgendaState;
  now?: Date;
}

function getEventStatusText(
  ev: PublicEventCatalogItem,
  now: Date
): { label: string; isOpen: boolean } {
  if (isEventQuotaFull(ev)) {
    return { label: "Kuota penuh", isOpen: false };
  }

  const regState = resolvePublicRegistrationState(
    {
      status: ev.status,
      allow_public_checkout: ev.allowPublicCheckout,
      registration_opens_at: ev.registrationOpensAt,
      registration_closes_at: ev.registrationClosesAt,
    },
    now
  );

  if (regState.canRegister) {
    return { label: "Pendaftaran dibuka", isOpen: true };
  }
  if (regState.badgeLabel === "Ditutup") {
    return { label: "Pendaftaran ditutup", isOpen: false };
  }
  return { label: regState.badgeLabel, isOpen: false };
}

function formatLocationLine(ev: PublicEventCatalogItem): string {
  if (ev.deliveryMode === "online") {
    return ev.location ? `Online · ${ev.location}` : "Online";
  }
  return ev.location || "Bandung";
}

export function AdaptiveAgendaSection({
  agenda,
  now = new Date(),
}: AdaptiveAgendaSectionProps) {
  const featuredEvent =
    agenda.status === "events" ? agenda.composition.items[0] : null;
  const secondaryEvents =
    agenda.status === "events" ? agenda.composition.items.slice(1) : [];

  return (
    <section
      id="agenda"
      aria-labelledby="agenda-heading"
      className={`${styles.agendaSec} scroll-mt-24`}
    >
      <div className={styles.wrap}>
        <div className={styles.agendaHead}>
          <div>
            <h2 id="agenda-heading" className={styles.h2Ed}>
              Workshop &amp; webinar,
              <br />
              <span className={styles.mutedTone}>
                terbuka untuk umum dan member.
              </span>
            </h2>
          </div>
          <p className={styles.pLead} style={{ marginTop: 0 }}>
            Agenda publik di halaman ini dikurasi khusus untuk kelas
            terstruktur, webinar daring, dan workshop praktik. Kamu bisa
            langsung mendaftar tanpa wajib menjadi anggota lebih dulu.
          </p>
        </div>

        {/* Gagal memuat katalog */}
        {agenda.status === "error" && (
          <div className={`${styles.agendaNotice} space-y-3`}>
            <p className="text-lg font-bold m-0">
              Jadwal belum bisa ditampilkan.
            </p>
            <p className={styles.pLead} style={{ marginTop: 0 }}>
              Daftar acara sedang terkendala saat dimuat. Kamu tetap bisa
              memeriksa jadwal terbaru langsung di halaman acara.
            </p>
            <div className="pt-2">
              <Link
                href="/acara"
                className={`${styles.btn} ${styles.btnOutline}`}
              >
                Buka halaman acara
              </Link>
            </div>
          </div>
        )}

        {/* Kosong sah tanpa acara publik mendatang */}
        {agenda.status === "empty" && (
          <div className={`${styles.agendaNotice} space-y-3`}>
            <p className="text-lg font-bold m-0">
              Jadwal workshop atau webinar berikutnya belum diumumkan.
            </p>
            <p className={styles.pLead} style={{ marginTop: 0 }}>
              Sambil menunggu kelas berikutnya dibuka, kamu bisa melihat
              dokumentasi kegiatan atau bergabung menjadi anggota untuk akses
              sesi mingguan.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                href="/galeri"
                className={`${styles.btn} ${styles.btnOutline}`}
              >
                Lihat kegiatan sebelumnya
              </Link>
              <Link href="/acara" className={styles.textLink}>
                Buka halaman acara
              </Link>
            </div>
          </div>
        )}

        {/* Fallback rutin valid */}
        {agenda.status === "routine" && (
          <div className={`${styles.agendaNotice} space-y-3`}>
            <div className={styles.efBadges} style={{ marginBottom: 0 }}>
              <span className={`${styles.stTag} ${styles.stPlain}`}>
                Kegiatan rutin komunitas
              </span>
              <span className="text-sm text-[var(--ink-muted)] self-center">
                {formatWibSchedule(
                  agenda.routineEvent.event_date,
                  agenda.routineEvent.start_time,
                  agenda.routineEvent.end_time
                )}
              </span>
            </div>

            <h3 className={styles.efTitle}>{agenda.routineEvent.title}</h3>

            {agenda.routineEvent.location && (
              <p className={styles.efDesc} style={{ marginTop: 4 }}>
                {agenda.routineEvent.location}
              </p>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link
                href="/acara"
                className={`${styles.btn} ${styles.btnOutline}`}
              >
                Buka halaman acara
              </Link>
              <Link href="/galeri" className={styles.textLink}>
                Lihat kegiatan sebelumnya
              </Link>
            </div>
          </div>
        )}

        {/* Acara publik aktif: 1 Featured Spread + baris sekunder bersih */}
        {featuredEvent &&
          (() => {
            const status = getEventStatusText(featuredEvent, now);
            const pricing = resolveEventPricingSummary(featuredEvent.tickets);

            return (
              <article className={styles.eventFeature}>
                <div className={styles.efMedia}>
                  <Image
                    src={
                      featuredEvent.posterUrl ||
                      "/assets/landing-page/sharing-session.jpg"
                    }
                    alt={featuredEvent.posterAlt || featuredEvent.title}
                    fill
                    unoptimized={Boolean(
                      featuredEvent.posterUrl &&
                        !featuredEvent.posterUrl.startsWith("/")
                    )}
                    sizes="(min-width: 1024px) 84vw, 100vw"
                  />
                </div>

                <div className={styles.efBody}>
                  <div className={styles.efTopRow}>
                    <div className={styles.efIntro}>
                      <div className={styles.efBadges}>
                        <span
                          className={`${styles.stTag} ${
                            status.isOpen ? styles.stOpen : styles.stPlain
                          }`}
                        >
                          {status.label}
                        </span>
                        <span
                          className={`${styles.stTag} ${
                            featuredEvent.deliveryMode === "online"
                              ? styles.stOnline
                              : styles.stPlain
                          }`}
                        >
                          {featuredEvent.deliveryMode === "online"
                            ? "Webinar Online"
                            : "Workshop"}
                        </span>
                        {featuredEvent.includesMembership && (
                          <span className={`${styles.stTag} ${styles.stPlain}`}>
                            Termasuk membership
                          </span>
                        )}
                      </div>

                      <h3 className={styles.efTitle}>{featuredEvent.title}</h3>

                      {featuredEvent.summary && (
                        <p className={styles.efDesc}>{featuredEvent.summary}</p>
                      )}
                    </div>

                    <div className={styles.efFoot}>
                      <Link
                        href={`/acara/${featuredEvent.slug}`}
                        className={`${styles.btn} ${styles.btnInk} ${styles.btnPillArrow}`}
                      >
                        <span>Lihat detail acara</span>
                        <span className={styles.btnCircle} aria-hidden="true">
                          <ArrowRight size={14} strokeWidth={2.4} />
                        </span>
                      </Link>

                      {agenda.status === "events" &&
                        agenda.composition.hasMore && (
                          <Link href="/acara" className={styles.textLink}>
                            Semua agenda
                          </Link>
                        )}
                    </div>
                  </div>

                  <div className={`${styles.efSpecs} ${styles.tnum}`}>
                    <div>
                      <span>Jadwal</span>
                      <strong>
                        {formatWibSchedule(
                          featuredEvent.eventDate,
                          featuredEvent.startTime,
                          featuredEvent.endTime
                        )}
                      </strong>
                    </div>
                    <div>
                      <span>Format / Lokasi</span>
                      <strong>{formatLocationLine(featuredEvent)}</strong>
                    </div>
                    <div className={styles.efSpecPrice}>
                      <span>Tiket</span>
                      <strong>
                        {featuredEvent.paymentMode === "manual" &&
                        (featuredEvent.priceTbd ||
                          !pricing.minPrice ||
                          pricing.minPrice <= 0)
                          ? "Info via WhatsApp"
                          : pricing.label}
                      </strong>
                    </div>
                  </div>
                </div>
              </article>
            );
          })()}

        {secondaryEvents.map((ev) => {
          const status = getEventStatusText(ev, now);
          const pricing = resolveEventPricingSummary(ev.tickets);

          return (
            <article key={ev.eventId} className={styles.eventSecondary}>
              <div className={styles.tnum}>
                <div className="text-sm font-bold leading-snug">
                  {formatWibSchedule(ev.eventDate, ev.startTime, ev.endTime)}
                </div>
              </div>

              <div className={styles.esThumb}>
                <Image
                  src={
                    ev.posterUrl || "/assets/landing-page/content-creator.JPG"
                  }
                  alt={ev.posterAlt || ev.title}
                  fill
                  unoptimized={Boolean(
                    ev.posterUrl && !ev.posterUrl.startsWith("/")
                  )}
                  sizes="176px"
                  className="object-cover"
                />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap gap-2">
                  <span
                    className={`${styles.stTag} ${
                      status.isOpen ? styles.stOpen : styles.stPlain
                    }`}
                  >
                    {status.label}
                  </span>
                  <span
                    className={`${styles.stTag} ${
                      ev.deliveryMode === "online"
                        ? styles.stOnline
                        : styles.stPlain
                    }`}
                  >
                    {formatLocationLine(ev)}
                  </span>
                </div>
                <h3 className={styles.esTitle}>
                  <Link
                    href={`/acara/${ev.slug}`}
                    className="hover:underline underline-offset-4 decoration-[#E8C025] decoration-2"
                  >
                    {ev.title}
                  </Link>
                </h3>
                {ev.summary && (
                  <p className="m-0 text-[13.5px] text-[var(--ink-muted)] line-clamp-2">
                    {ev.summary}
                  </p>
                )}
              </div>

              <div className={`${styles.tnum} ${styles.esPrice}`}>
                {ev.paymentMode === "manual" &&
                (ev.priceTbd || !pricing.minPrice || pricing.minPrice <= 0)
                  ? "Info via WhatsApp"
                  : pricing.label}
              </div>

              <Link
                href={`/acara/${ev.slug}`}
                className={`${styles.btn} ${styles.btnOutline}`}
              >
                Lihat detail
              </Link>
            </article>
          );
        })}

        {/* Bar Eksklusif Kegiatan Mingguan di Grup WhatsApp Anggota */}
        <div className={styles.waExclusiveBar}>
          <div className={styles.waBarLeft}>
            <span className={styles.waDot} aria-hidden="true" />
            <div>
              <div className={styles.waBarTitle}>
                Kegiatan mingguan diumumkan eksklusif di Grup WhatsApp Anggota
              </div>
              <p className={styles.waBarSub}>
                Jadwal rutin seperti Open Mic, Public Speaking Practice, Sharing
                Session, dan Networking di kafe Bandung dibagikan khusus di
                dalam grup agar suasana pertemuan tetap akrab dan terkurasi.
              </p>
            </div>
          </div>
          <Link
            href="/registration"
            className={`${styles.btn} ${styles.btnGold}`}
          >
            Gabung untuk akses grup
          </Link>
        </div>
      </div>
    </section>
  );
}
