"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Pause,
  Play,
} from "lucide-react";
import styles from "./home.module.css";

const PHOTOS = [
  {
    file: "gallery-section/public-speaking-practice.jpg",
    title: "Latihan public speaking",
    tag: "Sesi Mingguan",
    alt: "Seorang peserta bercerita di depan teman-teman yang duduk menyimak",
  },
  {
    file: "news-presenter.JPG",
    title: "Latihan presenter",
    tag: "Di Depan Kamera",
    alt: "Dua peserta berlatih membawakan berita dengan mikrofon",
  },
  {
    file: "open-mic.jpg",
    title: "Malam Open Mic",
    tag: "Panggung Terbuka",
    alt: "Pembicara di atas panggung menghadap penonton",
  },
] as const;

const PRACTICE_FORMATS = [
  "Open Mic Mingguan",
  "Public Speaking",
  "MC & Moderator",
  "News Presenter",
  "Content Creation",
  "Voice Over",
  "Personal Branding",
] as const;

export function HeroSplitSection() {
  const [index, setIndex] = useState(0);
  const [ribbonPaused, setRibbonPaused] = useState(false);
  const stageParallaxRef = useRef<HTMLDivElement | null>(null);
  const current = PHOTOS[index];

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    let rafId: number | null = null;
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        if (!stageParallaxRef.current) return;
        const y = Math.min(window.scrollY, 700);
        const shift = y * 0.045;
        stageParallaxRef.current.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const stepPhoto = (direction: -1 | 1) => {
    setIndex((i) => (i + direction + PHOTOS.length) % PHOTOS.length);
  };

  return (
    <div
      id="hero-section"
      className={`${styles.lightGrid} ${styles.goldRays} relative border-b border-[var(--pk-border)] overflow-x-clip`}
    >
      <section
        className={`${styles.hero} relative z-10`}
        aria-labelledby="hero-heading"
      >
        {/* Top Micro Metadata Rail (Mag28 coordinates & index — extreme small vs giant contrast) */}
        <div
          className={`${styles.heroLabel} flex flex-wrap items-center justify-between gap-4 border-b border-[var(--pk-border)] pb-4`}
        >
          <p className={styles.label}>00 / Panggung Kreator · Bandung</p>
          <div className="flex items-center gap-6 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--pk-ink-muted)]">
            <span className="hidden sm:inline">06.9175° S · 107.6191° E</span>
            <span className="text-[var(--pk-ink)] font-medium">
              Praktik Mingguan
            </span>
          </div>
        </div>

        {/* Monumental Typographic Statement (Mag28 Archivo Black solid + hollow stroke + gold) */}
        <div className="relative pr-0 xl:pr-8">
          <h1 id="hero-heading" className={styles.displayHero}>
            <span className={styles.maskLine}>
              <span className={styles.heroLine1}>
                Pertama{" "}
                <span className={styles.strokeTextInk}>Kali</span>
              </span>
            </span>
            <span className={styles.maskLine}>
              <span className={`${styles.heroLine2} inline-flex flex-wrap items-baseline gap-x-3 sm:gap-x-5`}>
                <span>Pegang</span>
                <span className="text-[var(--community-gold)]">Mic?</span>
                <small className="font-mono text-[10px] sm:text-[11px] font-medium tracking-[0.22em] text-[var(--pk-ink-muted)] uppercase align-middle leading-snug max-w-[20ch]">
                  Duduk dulu, lalu naik ke panggung.
                </small>
              </span>
            </span>
          </h1>

          {/* Vertical Right-Edge Micro Note (Mag28 signature) */}
          <span
            aria-hidden="true"
            className={`${styles.verticalNote} hidden xl:block absolute right-0 top-1`}
          >
            Pembicara &amp; Pendengar · Bandung
          </span>
        </div>

        {/* Lower Editorial Asymmetric Split: Copy + CTAs Left | Obsidian Stage Right */}
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-end pt-2">
          <div className="lg:col-span-5 flex flex-col justify-between gap-8">
            <p
              className={`${styles.heroBody} text-base sm:text-lg leading-relaxed text-[var(--pk-ink-2)] max-w-md`}
            >
              Boleh kok, duduk dulu dan dengarkan. Di Panggung Kreator, kita
              latihan bicara di depan orang lain, bergantian jadi pembicara dan
              pendengar setiap minggu.
            </p>

            <div
              className={`${styles.heroActions} flex flex-wrap items-center gap-4 sm:gap-6`}
            >
              <a href="#cerita" className={styles.action}>
                <span>Kenali komunitas</span>
                <ArrowDown size={15} aria-hidden="true" />
              </a>
              <Link href="/acara" className={styles.link}>
                <span>Lihat jadwal</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>

            <dl
              className={`${styles.heroMeta} pt-5 border-t border-[var(--pk-border)] grid grid-cols-3 gap-4 max-w-md`}
            >
              <div>
                <dt className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-[var(--pk-ink-muted)]">
                  01 · Format
                </dt>
                <dd className="text-xs sm:text-sm font-bold text-[var(--pk-ink)] mt-1">
                  Praktik Langsung
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-[var(--pk-ink-muted)]">
                  02 · Ritme
                </dt>
                <dd className="text-xs sm:text-sm font-bold text-[var(--pk-ink)] mt-1">
                  Rutin Mingguan
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-[var(--pk-ink-muted)]">
                  03 · Kota
                </dt>
                <dd className="text-xs sm:text-sm font-bold text-[var(--pk-ink)] mt-1">
                  Bandung
                </dd>
              </div>
            </dl>
          </div>

          {/* Right: Obsidian Stage with Sumslab Corner Ticks & Curtain Reveal */}
          <div
            ref={stageParallaxRef}
            className={`${styles.heroStageIn} lg:col-span-7 will-change-transform`}
          >
            <figure
              className={`${styles.stageCard} ${styles.cornerTicks}`}
              aria-label="Foto kegiatan komunitas Panggung Kreator"
            >
              <div className={styles.stageFrame}>
                {PHOTOS.map((item, i) => {
                  const isActive = index === i;
                  return (
                    <div
                      key={item.file}
                      aria-hidden={!isActive}
                      className={`absolute inset-0 transition-[opacity,transform,filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isActive
                          ? "opacity-100 scale-100 blur-0 z-10"
                          : "opacity-0 scale-[1.04] blur-[4px] z-0 pointer-events-none"
                      }`}
                    >
                      <Image
                        src={`/assets/landing-page/${item.file}`}
                        alt={item.alt}
                        fill
                        preload={i === 0}
                        fetchPriority={i === 0 ? "high" : undefined}
                        sizes="(min-width: 1024px) 54vw, 100vw"
                        className={`${styles.photoFilmWarm} object-cover object-[50%_32%]`}
                      />
                    </div>
                  );
                })}

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 z-20 bg-gradient-to-t from-[#0C0C0B]/90 via-[#0C0C0B]/30 to-transparent"
                />

                <div className="absolute top-4 left-4 z-20 inline-flex items-center gap-2 px-3 py-1.5 bg-[#0C0C0B]/85 backdrop-blur-sm text-[#F1F0EB] border border-white/15 font-mono text-[9.5px] uppercase tracking-[0.2em]">
                  <span
                    aria-hidden="true"
                    className="size-1.5 bg-[var(--community-gold)]"
                  />
                  {current.tag}
                </div>

                {/* Interactive Thumbnail Switcher */}
                <div
                  className="absolute left-4 right-4 bottom-4 z-20 flex items-end justify-between gap-3"
                  role="group"
                  aria-label="Pilih foto suasana latihan"
                >
                  <div className="flex gap-2">
                    {PHOTOS.map((item, i) => {
                      const active = index === i;
                      return (
                        <button
                          key={item.file}
                          type="button"
                          aria-label={`Tampilkan foto ${item.title}`}
                          aria-pressed={active}
                          onClick={() => setIndex(i)}
                          className={`relative h-11 sm:h-13 aspect-[4/3] overflow-hidden cursor-pointer border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                            active
                              ? "border-[var(--community-gold)] scale-[1.03] shadow-[0_8px_18px_rgba(0,0,0,0.45)]"
                              : "border-white/35 opacity-70 hover:opacity-100 hover:-translate-y-0.5"
                          }`}
                        >
                          <Image
                            src={`/assets/landing-page/${item.file}`}
                            alt=""
                            fill
                            sizes="80px"
                            className={`object-cover ${active ? "" : "grayscale"}`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Caption & Unboxed Controls */}
              <figcaption className="flex items-center justify-between gap-3 px-5 py-3.5 bg-[#0C0C0B] text-[#F1F0EB] border-t border-white/10">
                <div aria-live="polite" aria-atomic="true" className="min-w-0">
                  <span className="font-mono text-[10.5px] font-semibold tracking-[0.18em] text-[var(--community-gold)] mr-3">
                    0{index + 1} / 0{PHOTOS.length}
                  </span>
                  <span className="text-xs sm:text-sm font-medium text-[#F1F0EB] truncate">
                    {current.title}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label="Foto sebelumnya"
                    onClick={() => stepPhoto(-1)}
                    className="size-9 inline-flex items-center justify-center bg-white/[0.06] text-[#F1F0EB] hover:bg-[var(--community-gold)] hover:text-[#0D0D0C] active:scale-95 transition-colors cursor-pointer"
                  >
                    <ArrowLeft size={15} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Foto berikutnya"
                    onClick={() => stepPhoto(1)}
                    className="size-9 inline-flex items-center justify-center bg-white/[0.06] text-[#F1F0EB] hover:bg-[var(--community-gold)] hover:text-[#0D0D0C] active:scale-95 transition-colors cursor-pointer"
                  >
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </div>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Architectural Obsidian Practice Ribbon with Pause Control */}
      <div
        className={`${styles.obsidianStage} ${styles.ribbonOuter} ${
          ribbonPaused ? styles.ribbonPaused : ""
        } border-t border-white/10 py-3.5`}
      >
        <div className="max-w-7xl mx-auto px-6 flex items-center gap-4">
          <button
            type="button"
            onClick={() => setRibbonPaused((p) => !p)}
            aria-pressed={ribbonPaused}
            aria-label={
              ribbonPaused
                ? "Putar baris daftar latihan"
                : "Jeda baris daftar latihan"
            }
            className="shrink-0 relative z-10 inline-flex items-center gap-1.5 px-3 py-1.5 border border-white/15 bg-white/5 hover:bg-[var(--community-gold)] hover:text-[#0D0D0C] hover:border-[var(--community-gold)] text-[9.5px] font-mono uppercase tracking-[0.18em] text-[#F1F0EB] transition-colors cursor-pointer"
          >
            {ribbonPaused ? (
              <Play size={10} aria-hidden="true" />
            ) : (
              <Pause size={10} aria-hidden="true" />
            )}
            <span>{ribbonPaused ? "Putar" : "Jeda"}</span>
          </button>

          <div className="overflow-hidden flex-1 [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]">
            <div className={styles.ribbonTrack}>
              {[0, 1].map((dup) => (
                <div
                  key={dup}
                  aria-hidden={dup === 1}
                  className="flex items-center shrink-0"
                >
                  {PRACTICE_FORMATS.map((item) => (
                    <span
                      key={`${dup}-${item}`}
                      className="inline-flex items-center gap-5 px-5 font-mono text-[11px] uppercase tracking-[0.2em] text-[#F1F0EB]/85"
                    >
                      <span>{item}</span>
                      <span
                        aria-hidden="true"
                        className="size-1.5 bg-[var(--community-gold)]"
                      />
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
