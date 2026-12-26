import React from "react";
import Link from "next/link";
import { Calendar, Globe, MapPin, ArrowUpRight, Sparkles } from "lucide-react";
import { publicPageMetadata } from "@/lib/seo";
import {
  formatRupiah,
  formatWibSchedule,
  listPublicEvents,
  resolvePublicRegistrationState,
} from "@/lib/events/public-catalog";

export const metadata = publicPageMetadata(
  "/acara",
  "Agenda Workshop & Kelas",
  "Ikuti workshop tatap muka dan kelas online public speaking, content creation, dan pengembangan kreator bersama Panggung Kreator."
);

export const dynamic = "force-dynamic";

export default async function AcaraCatalogPage() {
  const events = await listPublicEvents();
  const now = new Date();

  return (
    <div className="min-h-[75vh] bg-white dark:bg-[#2c2c2c] text-[#2c2c2c] dark:text-white">
      {/* Header Section */}
      <section className="border-b border-[#2c2c2c]/15 dark:border-white/15 py-16 md:py-24 px-6">
        <div className="max-w-7xl mx-auto space-y-4">
          <span className="inline-block font-mono text-[11px] uppercase tracking-[0.25em] font-bold bg-[#ffe78a] text-black px-3 py-1">
            Agenda Panggung Kreator
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight uppercase max-w-3xl leading-[1.05]">
            Workshop & Kelas Terdekat
          </h1>
          <p className="text-sm sm:text-base text-[#2c2c2c]/75 dark:text-white/75 max-w-2xl leading-relaxed">
            Ruang belajar terarah untuk melatih keberanian berbicara, menyusun pesan, dan berkarya secara konsisten — tersedia tatap muka di Bandung maupun daring.
          </p>
        </div>
      </section>

      {/* Catalog List */}
      <section className="py-12 md:py-16 px-6">
        <div className="max-w-7xl mx-auto">
          {events.length === 0 ? (
            <div className="border border-[#2c2c2c]/20 dark:border-white/20 p-10 sm:p-14 text-center space-y-4">
              <p className="font-mono text-xs uppercase tracking-[0.2em] opacity-60">
                Belum Ada Kelas Terbit
              </p>
              <h2 className="text-xl sm:text-2xl font-bold">
                Jadwal workshop & kelas baru sedang disiapkan.
              </h2>
              <p className="text-sm opacity-75 max-w-lg mx-auto">
                Sambil menunggu kelas berikutnya dibuka, Anda dapat mengenal komunitas atau bergabung menjadi member Panggung Kreator.
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-3">
                <Link
                  href="/tentang"
                  className="inline-flex items-center gap-2 px-6 py-3 text-xs font-bold uppercase tracking-[0.2em] border border-[#2c2c2c] dark:border-white hover:bg-[#2c2c2c] hover:text-white dark:hover:bg-white dark:hover:text-[#2c2c2c] transition-colors"
                >
                  Kenali Komunitas
                </Link>
              </div>
            </div>
          ) : events.length === 1 ? (
            // Satu kelas cukup satu sorotan editorial (sesuai aturan produk UX-01/AC-01)
            (() => {
              const ev = events[0];
              const regState = resolvePublicRegistrationState(
                {
                  status: ev.status,
                  allow_public_checkout: ev.allowPublicCheckout,
                  registration_opens_at: ev.registrationOpensAt,
                  registration_closes_at: ev.registrationClosesAt,
                },
                now
              );
              const minPrice =
                ev.tickets.length > 0
                  ? Math.min(...ev.tickets.map((t) => t.price))
                  : 0;

              return (
                <article className="grid grid-cols-1 lg:grid-cols-12 border border-[#2c2c2c] dark:border-white">
                  <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#2c2c2c] dark:border-white bg-zinc-100 dark:bg-zinc-800 aspect-[4/3] lg:aspect-auto">
                    {ev.posterUrl ? (
                      <img
                        src={ev.posterUrl}
                        alt={ev.posterAlt || ev.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full min-h-[240px] flex items-center justify-center p-8 text-center font-mono text-xs uppercase tracking-widest opacity-50">
                        {ev.title}
                      </div>
                    )}
                  </div>
                  <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-6">
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider">
                        <span className="px-2.5 py-1 bg-[#ffe78a] text-black font-bold">
                          {regState.badgeLabel}
                        </span>
                        <span className="px-2.5 py-1 border border-current/25 inline-flex items-center gap-1">
                          {ev.deliveryMode === "online" ? (
                            <>
                              <Globe size={12} /> Online
                            </>
                          ) : (
                            <>
                              <MapPin size={12} /> Offline
                            </>
                          )}
                        </span>
                        {ev.includesMembership && (
                          <span className="px-2.5 py-1 bg-emerald-600 text-white font-bold inline-flex items-center gap-1">
                            <Sparkles size={12} /> Termasuk Membership
                          </span>
                        )}
                      </div>

                      <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                        {ev.title}
                      </h2>

                      {ev.summary && (
                        <p className="text-sm sm:text-base opacity-80 leading-relaxed">
                          {ev.summary}
                        </p>
                      )}

                      <div className="space-y-1.5 text-xs sm:text-sm font-mono pt-2">
                        <p className="flex items-center gap-2">
                          <Calendar size={14} className="shrink-0" />
                          <span>{formatWibSchedule(ev.eventDate, ev.startTime, ev.endTime)}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          {ev.deliveryMode === "online" ? (
                            <Globe size={14} className="shrink-0" />
                          ) : (
                            <MapPin size={14} className="shrink-0" />
                          )}
                          <span>{ev.location}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-current/15">
                      <div>
                        <span className="block font-mono text-[10px] uppercase tracking-widest opacity-60">
                          Mulai dari
                        </span>
                        <span className="text-xl font-black font-mono">
                          {formatRupiah(minPrice)}
                        </span>
                      </div>
                      <Link
                        href={`/acara/${ev.slug}`}
                        className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#2c2c2c] text-white dark:bg-white dark:text-[#2c2c2c] text-xs font-bold uppercase tracking-[0.2em] hover:opacity-90 transition-opacity"
                      >
                        <span>Lihat Detail</span>
                        <ArrowUpRight size={15} />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })()
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((ev) => {
                const regState = resolvePublicRegistrationState(
                  {
                    status: ev.status,
                    allow_public_checkout: ev.allowPublicCheckout,
                    registration_opens_at: ev.registrationOpensAt,
                    registration_closes_at: ev.registrationClosesAt,
                  },
                  now
                );
                const minPrice =
                  ev.tickets.length > 0
                    ? Math.min(...ev.tickets.map((t) => t.price))
                    : 0;

                return (
                  <article
                    key={ev.eventId}
                    className="border border-[#2c2c2c]/25 dark:border-white/25 flex flex-col justify-between bg-white dark:bg-[#2c2c2c]"
                  >
                    <div>
                      <div className="aspect-video border-b border-current/15 bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                        {ev.posterUrl ? (
                          <img
                            src={ev.posterUrl}
                            alt={ev.posterAlt || ev.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center p-4 font-mono text-[11px] uppercase tracking-widest opacity-50 text-center">
                            {ev.title}
                          </div>
                        )}
                      </div>
                      <div className="p-5 space-y-3">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider">
                          <span className="px-2 py-0.5 bg-[#ffe78a] text-black font-bold">
                            {regState.badgeLabel}
                          </span>
                          <span className="px-2 py-0.5 border border-current/25">
                            {ev.deliveryMode === "online" ? "Online" : "Offline"}
                          </span>
                        </div>
                        <h2 className="text-lg font-bold leading-snug">
                          <Link href={`/acara/${ev.slug}`} className="hover:underline">
                            {ev.title}
                          </Link>
                        </h2>
                        {ev.summary && (
                          <p className="text-xs opacity-75 line-clamp-2">{ev.summary}</p>
                        )}
                        <div className="space-y-1 text-[11px] font-mono opacity-80 pt-1">
                          <p>{formatWibSchedule(ev.eventDate, ev.startTime, ev.endTime)}</p>
                          <p>{ev.location}</p>
                        </div>
                      </div>
                    </div>

                    <div className="p-5 pt-4 border-t border-current/15 flex items-center justify-between gap-3">
                      <span className="font-mono font-bold text-sm">
                        {formatRupiah(minPrice)}
                      </span>
                      <Link
                        href={`/acara/${ev.slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] hover:underline"
                      >
                        <span>Detail</span>
                        <ArrowUpRight size={14} />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
