"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import styles from "./home.module.css";

interface StoryChapter {
  id: string;
  num: string;
  eyebrow: string;
  title: string;
  body: string;
  detail: string;
  image: string;
  alt: string;
}

const CHAPTERS: StoryChapter[] = [
  {
    id: "chapter-datang",
    num: "01",
    eyebrow: "Datang & Duduk",
    title: "Mulai dari kursi penonton.",
    body: "Kamu masuk ruangan, cari tempat duduk, lalu berkenalan dengan orang di sebelahmu. Banyak yang datang pertama kali dengan rasa gugup yang sama.",
    detail: "Tidak wajib langsung tampil di malam pertama. Dengarkan dulu ritme ruangannya.",
    image: "/assets/landing-page/journey-section/01-datng-duduk.jpg",
    alt: "Peserta duduk bersama menyimak pembicara di sesi komunitas",
  },
  {
    id: "chapter-tampil",
    num: "02",
    eyebrow: "Berani Pegang Mic",
    title: "Giliranmu maju ke depan ruangan.",
    body: "Di layar ponsel cuma ada satu kalimat pembuka. Kamu menarik napas, maju, lalu mulai cerita tentang kejadian lucu di angkot tadi pagi.",
    detail: "Teman-teman menyimak sampai selesai, bahkan saat kamu sempat berhenti sejenak mencari kata.",
    image: "/assets/landing-page/journey-section/02-berani-tampil.jpg",
    alt: "Peserta berdiri memegang mikrofon dan mulai bercerita di depan peserta lain",
  },
  {
    id: "chapter-evaluasi",
    num: "03",
    eyebrow: "Dengar Masukan",
    title: "Tanya bagian mana yang paling kebayang.",
    body: "Ada yang tertawa. Ada yang penasaran bagaimana akhirnya. Seusai tampil, kamu mendengar langsung sudut pandang pendengar tanpa menghakimi.",
    detail: "Umpan balik konkret membantumu tahu jeda mana yang kuat dan bagian mana yang bisa dipadatkan.",
    image: "/assets/landing-page/journey-section/03-evaluasi.jpg",
    alt: "Peserta berdiskusi dan saling memberi masukan setelah sesi tampil",
  },
  {
    id: "chapter-berkarya",
    num: "04",
    eyebrow: "Tampil & Berkarya",
    title: "Dari panggung sampai ke depan kamera.",
    body: "Minggu depan, coba buka ceritamu dengan bagian yang paling diingat penonton. Atau rekam jadi video pendek untuk konten pertamamu.",
    detail: "Keberanian bicara di ruang kecil menjadi bekal saat memandu acara, presentasi, atau merekam karya.",
    image: "/assets/landing-page/journey-section/04-tampilaja.jpg",
    alt: "Peserta tampil percaya diri di atas panggung komunitas Panggung Kreator",
  },
];

const MANIFESTO_WORDS: Array<{ word: string; accent: boolean }> = [
  ...["Gugup", "itu", "wajar.", "Yang", "membuat", "seseorang", "terbiasa", "bicara", "adalah"].map(
    (word) => ({ word, accent: false })
  ),
  ...["ruang", "latihan", "yang", "aman,"].map((word) => ({ word, accent: true })),
  ...["tempat", "kita", "berpindah", "pelan-pelan", "dari", "kursi", "penonton", "ke", "depan", "ruangan."].map(
    (word) => ({ word, accent: false })
  ),
];

export function StorySection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [manifestoProgress, setManifestoProgress] = useState(1);
  const [storyProgress, setStoryProgress] = useState(0);
  const [monumentDrift, setMonumentDrift] = useState(0);
  const monumentRef = useRef<HTMLDivElement | null>(null);
  const manifestoRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const chapterRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId: number | null = null;

    if (prefersReduced) {
      rafId = window.requestAnimationFrame(() => {
        setManifestoProgress(1);
        setStoryProgress(1);
        setMonumentDrift(0);
      });
      return () => {
        if (rafId !== null) window.cancelAnimationFrame(rafId);
      };
    }

    const updateScrollState = () => {
      rafId = null;
      const vh = window.innerHeight || 1;

      // 1. Subtle counter-drift on Mag28 monumental staggered lines
      if (monumentRef.current) {
        const rect = monumentRef.current.getBoundingClientRect();
        const norm = Math.max(-1, Math.min(1, (rect.top + rect.height * 0.5 - vh * 0.5) / vh));
        setMonumentDrift(norm * 20);
      }

      // 2. Sumslab word-by-word scroll illumination
      if (manifestoRef.current) {
        const rect = manifestoRef.current.getBoundingClientRect();
        const start = vh * 0.9;
        const end = vh * 0.25;
        const p = (start - rect.top) / Math.max(1, start - end);
        setManifestoProgress(Math.max(0.08, Math.min(1, p)));
      }

      // 3. Sticky 4-chapter vertical thread progress & active chapter
      if (stageRef.current) {
        const rect = stageRef.current.getBoundingClientRect();
        const scrollable = Math.max(1, rect.height - vh * 0.65);
        const passed = Math.max(0, vh * 0.35 - rect.top);
        setStoryProgress(Math.max(0, Math.min(1, passed / scrollable)));
      }

      const aim = vh * 0.48;
      let nextIdx = 0;
      chapterRefs.current.forEach((el, i) => {
        if (!el) return;
        if (el.getBoundingClientRect().top <= aim) {
          nextIdx = i;
        }
      });
      setActiveIndex(nextIdx);
    };

    const schedule = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateScrollState);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const jumpToChapter = (idx: number) => {
    setActiveIndex(idx);
    const el = chapterRefs.current[idx];
    if (!el) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const top = el.getBoundingClientRect().top + window.scrollY - 120;
    window.scrollTo({
      top: Math.max(0, top),
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  const activeChapter = CHAPTERS[activeIndex];

  return (
    <section
      id="cerita"
      className={`${styles.goldRays} border-b border-[var(--pk-border)] bg-[var(--pk-canvas)] scroll-mt-20 overflow-x-clip`}
    >
      {/* Part A: Mag28 Monumental Staggered Typographic Statement */}
      <div
        ref={monumentRef}
        className="max-w-7xl mx-auto px-6 pt-20 pb-14 md:pt-28 md:pb-20 relative z-10"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
          <p className={styles.label}>01 / Malam Open Mic</p>
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--pk-ink-muted)]">
            #OneStageOneProgress
          </span>
        </div>

        <div
          aria-label="Dari kursi penonton ke depan ruangan"
          className={`${styles.displayMonument} space-y-1 sm:space-y-2 select-none`}
        >
          <div
            className="text-[var(--pk-ink)] will-change-transform"
            style={{ transform: `translate3d(${(-monumentDrift).toFixed(1)}px, 0, 0)` }}
          >
            DARI KURSI
          </div>
          <div
            className={`${styles.strokeTextInk} pl-[6vw] sm:pl-[9vw] will-change-transform`}
            style={{ transform: `translate3d(${(monumentDrift * 0.85).toFixed(1)}px, 0, 0)` }}
          >
            PENONTON.
          </div>
          <div
            className="text-right text-[var(--pk-ink)] will-change-transform"
            style={{ transform: `translate3d(${(-monumentDrift * 0.7).toFixed(1)}px, 0, 0)` }}
          >
            KE DEPAN
          </div>
          <div
            className="text-right text-[var(--community-gold)] pr-0 sm:pr-[4vw] will-change-transform"
            style={{ transform: `translate3d(${(monumentDrift * 0.6).toFixed(1)}px, 0, 0)` }}
          >
            RUANGAN.
          </div>
        </div>
      </div>

      {/* Part B: Sumslab Vertical Gold Thread Drop + Word-by-Word Illuminated Manifesto */}
      <div
        ref={manifestoRef}
        className="max-w-7xl mx-auto px-6 pb-16 md:pb-24 border-b border-[var(--pk-border)] relative z-10"
      >
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-3 flex lg:flex-col items-center lg:items-start gap-4">
            <div className="w-[1.5px] h-16 bg-[var(--pk-border)] overflow-hidden hidden lg:block">
              <div
                className="w-full h-full bg-[var(--community-gold)] origin-top transition-transform duration-150"
                style={{ transform: `scaleY(${manifestoProgress})` }}
              />
            </div>
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="size-2 bg-[var(--community-gold)]"
              />
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--pk-ink-muted)]">
                Alur Cerita · 01–04
              </span>
            </div>
          </div>

          <div className="lg:col-span-9">
            <p className="text-xl sm:text-3xl lg:text-[2.25rem] font-title font-semibold leading-[1.24] tracking-[-0.03em] text-balance">
              {MANIFESTO_WORDS.map((token, i) => {
                const wordThreshold = i / MANIFESTO_WORDS.length;
                const lit = manifestoProgress >= wordThreshold;
                return (
                  <span
                    key={`${token.word}-${i}`}
                    className={`inline-block mr-[0.26em] transition-[color,opacity] duration-300 ${
                      lit
                        ? token.accent
                          ? "text-[var(--pk-ink)] underline decoration-[var(--community-gold)] decoration-[3px] underline-offset-[6px]"
                          : "text-[var(--pk-ink)] opacity-100"
                        : "text-[var(--pk-ink-muted)] opacity-30"
                    }`}
                  >
                    {token.word}
                  </span>
                );
              })}
            </p>
          </div>
        </div>
      </div>

      {/* Part C: 4-Chapter Sticky Stage (Sumslab thread + Fluid Membership ledger feel) */}
      <div
        ref={stageRef}
        className="max-w-7xl mx-auto px-6 py-16 md:py-24 grid lg:grid-cols-12 gap-10 lg:gap-14 items-start relative z-10"
      >
        {/* Left Sticky Stage (Desktop) */}
        <div className="lg:col-span-6 lg:sticky lg:top-20 space-y-3.5 pb-6">
          <div
            className={`${styles.stageCard} ${styles.cornerTicks}`}
            aria-live="polite"
          >
            <div className="relative aspect-[4/3] sm:aspect-[4/3.55] bg-[#0C0C0B] overflow-hidden">
              {CHAPTERS.map((chapter, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <div
                    key={chapter.id}
                    aria-hidden={!isActive}
                    className={`absolute inset-0 transition-[opacity,transform,filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive
                        ? "opacity-100 scale-100 blur-0 z-10"
                        : "opacity-0 scale-[1.05] blur-[6px] z-0 pointer-events-none"
                    }`}
                  >
                    <Image
                      src={chapter.image}
                      alt={chapter.alt}
                      fill
                      sizes="(min-width: 1024px) 46vw, 100vw"
                      className={`${styles.photoFilmWarm} object-cover`}
                    />
                  </div>
                );
              })}

              <div className="absolute top-4 left-4 z-20 inline-flex items-center gap-2.5 px-3.5 py-1.5 bg-[#0C0C0B]/85 backdrop-blur-sm border border-white/15 text-[#F1F0EB] font-mono text-[10px] uppercase tracking-[0.18em]">
                <span className="text-[var(--community-gold)] font-bold">
                  {activeChapter.num} / 0{CHAPTERS.length}
                </span>
                <span aria-hidden="true" className="opacity-35">
                  |
                </span>
                <span>{activeChapter.eyebrow}</span>
              </div>
            </div>

            <div className="px-5 py-4 bg-[#0C0C0B] text-[#F1F0EB] border-t border-white/10 flex items-center justify-between gap-4">
              <p className="text-xs sm:text-sm text-[#D6D2C7] leading-snug">
                {activeChapter.detail}
              </p>
              <span className="shrink-0 font-mono text-[10px] uppercase tracking-widest text-[var(--community-gold)]">
                Tahap {activeChapter.num}
              </span>
            </div>
          </div>

          {/* Open Hairline Chapter Selector */}
          <div
            className="grid grid-cols-4 gap-2 pt-1"
            role="tablist"
            aria-label="Tahap perjalanan peserta"
          >
            {CHAPTERS.map((ch, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={ch.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => jumpToChapter(idx)}
                  className={`relative text-left px-3 py-2.5 border-t-2 transition-colors duration-250 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pk-ink)] ${
                    isActive
                      ? "border-t-[var(--community-gold)] bg-[var(--pk-surface)] text-[var(--pk-ink)]"
                      : "border-t-[var(--pk-border)] bg-transparent text-[var(--pk-ink-2)] hover:text-[var(--pk-ink)] hover:bg-[var(--pk-surface)]/60"
                  }`}
                >
                  <span
                    className={`block font-mono text-[10px] font-bold tracking-[0.16em] ${
                      isActive
                        ? "text-[var(--pk-ink)]"
                        : "text-[var(--pk-ink-muted)]"
                    }`}
                  >
                    {ch.num}
                  </span>
                  <span className="block text-[11px] font-semibold truncate mt-0.5">
                    {ch.eyebrow}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Narrative Column with Vertical Signal Thread */}
        <div className="lg:col-span-6 relative lg:pl-10">
          <div
            aria-hidden="true"
            className="hidden lg:block absolute left-3 top-6 bottom-24 w-[1.5px] bg-[var(--pk-border)]"
          >
            <div
              className="w-full bg-[var(--community-gold)] origin-top transition-transform duration-150"
              style={{
                height: "100%",
                transform: `scaleY(${Math.max(0.08, storyProgress)})`,
              }}
            />
          </div>

          <div className="space-y-4 lg:space-y-12">
            {CHAPTERS.map((chapter, idx) => {
              const isActive = idx === activeIndex;
              return (
                <article
                  key={chapter.id}
                  ref={(el) => {
                    chapterRefs.current[idx] = el;
                  }}
                  onClick={() => setActiveIndex(idx)}
                  className={`relative p-6 sm:p-8 border-l-2 transition-[opacity,transform,border-color,background-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:min-h-[34vh] flex flex-col justify-center cursor-pointer ${
                    isActive
                      ? "bg-[var(--pk-surface)] border-l-[var(--community-gold)] shadow-[0_24px_54px_-34px_rgba(13,13,12,0.18)] opacity-100 translate-y-0"
                      : "bg-transparent border-l-transparent opacity-45 hover:opacity-85 hover:bg-[var(--pk-surface)]/40 lg:translate-y-1"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`hidden lg:block absolute -left-[33px] top-10 size-2.5 border transition-all duration-300 ${
                      isActive
                        ? "bg-[var(--community-gold)] border-[var(--pk-ink)] scale-125"
                        : "bg-[var(--pk-canvas)] border-[var(--pk-ink-muted)]"
                    }`}
                  />

                  <div className="flex items-center justify-between gap-3 mb-3">
                    <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[var(--pk-ink-muted)]">
                      {chapter.num} · {chapter.eyebrow}
                    </span>
                    {isActive && (
                      <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[var(--pk-ink)]">
                        <span
                          aria-hidden="true"
                          className="size-1.5 bg-[var(--community-gold)]"
                        />
                        Aktif
                      </span>
                    )}
                  </div>

                  <h2 className="font-display text-2xl sm:text-3xl uppercase tracking-[-0.04em] leading-[1.02] text-[var(--pk-ink)] mb-3">
                    {chapter.title}
                  </h2>

                  <p className="text-sm sm:text-base leading-relaxed text-[var(--pk-ink-2)] max-w-lg">
                    {chapter.body}
                  </p>
                </article>
              );
            })}
          </div>

          <div className="mt-10 pt-6 border-t border-[var(--pk-border)] flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-[var(--pk-ink-2)] max-w-sm">
              Ingin tahu cerita berdirinya komunitas dan prinsip latihan kami?
            </p>
            <Link className={styles.link} href="/tentang">
              <span>Tentang Panggung Kreator</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
