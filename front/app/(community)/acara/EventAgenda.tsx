import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, Clock3, MapPin, Monitor } from "lucide-react";
import { getTodayWibDateString } from "@/lib/events/agenda-layout";
import {
  formatWibSchedule,
  isEventQuotaFull,
  resolveEventPricingSummary,
  resolvePublicRegistrationState,
  type PublicEventCatalogItem,
  type PublicEventsCatalogResult,
} from "@/lib/events/public-catalog";
import s from "./agenda.module.css";

type AgendaProps = { catalog: PublicEventsCatalogResult; now: Date };

export function EventAgenda({ catalog, now }: AgendaProps) {
  const today = getTodayWibDateString(now);
  const upcoming: PublicEventCatalogItem[] = [];
  const archive: PublicEventCatalogItem[] = [];

  for (const event of catalog.events) {
    const end = event.endTime && event.endTime !== "selesai"
      ? Date.parse(`${event.eventDate}T${event.endTime}+07:00`)
      : NaN;
    const past = event.eventDate < today || end <= now.getTime();
    if (past || event.status === "completed" || event.status === "cancelled") {
      archive.push(event);
    } else {
      upcoming.push(event);
    }
  }

  const failed = catalog.status === "error";
  const hasSchedule = upcoming.length > 0;

  return (
    <div className={s.page}>
      <div className={s.wrap}>
        <header className={hasSchedule ? s.heading : s.intro}>
          <div>
            <h1>Workshop <span>&amp; kelas.</span></h1>
            {hasSchedule ? (
              <p>Lihat jadwal, lokasi, dan pilihan tiket. Semua waktu mengikuti WIB.</p>
            ) : failed ? (
              <>
                <p role="alert">Jadwal belum bisa dimuat. Coba muat ulang halaman ini.</p>
                <form action="/acara" method="get">
                  <button className={s.button} type="submit">Muat ulang jadwal</button>
                </form>
              </>
            ) : (
              <>
                <p>Belum ada jadwal baru. Sambil menunggu kelas berikutnya, lihat bagaimana kami berlatih di Panggung Kreator.</p>
                <div className={s.actions}>
                  <Link className={s.button} href="/galeri">Lihat galeri kegiatan</Link>
                  <Link className={`${s.button} ${s.outline}`} href="/tentang">Kenali komunitas</Link>
                </div>
              </>
            )}
          </div>
          {!hasSchedule && (
            <Image
              src="/assets/landing-page/gallery-section/public-speaking-practice.jpg"
              alt="Peserta berlatih presentasi di depan anggota Panggung Kreator"
              width={1280}
              height={719}
              sizes="(max-width: 720px) 100vw, (max-width: 1280px) 46vw, 540px"
              className={s.photo}
              priority
            />
          )}
        </header>

        {hasSchedule && (
          <section aria-label="Agenda mendatang" className={s.schedule}>
            {upcoming.map((event) => (
              <EventRow key={event.eventId} event={event} now={now} featured={upcoming.length === 1} />
            ))}
          </section>
        )}
        {archive.length > 0 && (
          <details className={s.archive}>
            <summary>Arsip acara <ChevronDown size={20} aria-hidden="true" /></summary>
            {archive.reverse().map((event) => (
              <EventRow key={event.eventId} event={event} now={now} archived />
            ))}
          </details>
        )}
      </div>

      <section className={s.weekly} aria-labelledby="weekly-heading">
        <div className={s.wrap}>
          <Image src="/assets/landing-page/open-mic.jpg"
            alt="Seorang anggota tampil di depan peserta Open Mic"
            width={800} height={500} sizes="(max-width: 720px) 100vw, 42vw" />
          <div>
            <h2 id="weekly-heading">Mencari jadwal <span>latihan mingguan?</span></h2>
            <p>Jadwal Open Mic, Public Speaking Practice, dan pertemuan rutin di Bandung kami bagikan di grup WhatsApp anggota.</p>
            <Link href="/registration" className={s.button}>Gabung Membership</Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function EventRow({ event, now, featured, archived }: {
  event: PublicEventCatalogItem;
  now: Date;
  featured?: boolean;
  archived?: boolean;
}) {
  const registration = resolvePublicRegistrationState({
    status: event.status,
    allow_public_checkout: event.allowPublicCheckout,
    registration_opens_at: event.registrationOpensAt,
    registration_closes_at: event.registrationClosesAt,
  }, now);
  const full = isEventQuotaFull(event);
  const open = !archived && registration.canRegister && !full;
  let status = registration.badgeLabel;
  if (archived) status = event.status === "cancelled" ? "Dibatalkan" : "Selesai";
  else if (full) status = "Kuota penuh";
  else if (open) status = "Pendaftaran dibuka";
  const online = event.deliveryMode === "online";
  const LocationIcon = online ? Monitor : MapPin;
  const url = `/acara/${event.slug}`;
  const schedule = formatWibSchedule(event.eventDate, event.startTime, event.endTime);
  const [date, time] = schedule.split(" · ");
  const when = event.posterUrl ? schedule : time;

  return (
    <article className={s.event} data-featured={featured}>
      {event.posterUrl ? (
        <div className={s.poster}>
          <Image src={event.posterUrl} alt={event.posterAlt || event.title}
            width={800} height={800}
            unoptimized={!event.posterUrl.startsWith("/")}
            sizes="(max-width: 720px) 100vw, 42vw" />
        </div>
      ) : (
        <time className={s.date} dateTime={event.eventDate}>{date}</time>
      )}
      <div className={s.info}>
        <div className={s.tags}>
          <span data-open={open}>{status}</span>
          <span data-online={online}>{online ? "Online" : "Tatap muka"}</span>
          {event.includesMembership && <span>Termasuk membership</span>}
        </div>
        <h2><Link href={url}>{event.title}</Link></h2>
        {event.summary && <p>{event.summary}</p>}
        <div className={s.facts}>
          {when && (
            <div><Clock3 aria-hidden="true" size={18} />
              <time dateTime={event.eventDate}>
                {when}
              </time>
            </div>
          )}
          {event.location && <div><LocationIcon aria-hidden="true" size={18} />{event.location}</div>}
        </div>
        <div className={s.entry}>
          {!archived && <strong>{resolveEventPricingSummary(event.tickets).label}</strong>}
          <Link className={s.button} href={url} aria-label={`Lihat detail ${event.title}`}>
            Lihat detail <ArrowUpRight aria-hidden="true" size={17} />
          </Link>
        </div>
      </div>
    </article>
  );
}
