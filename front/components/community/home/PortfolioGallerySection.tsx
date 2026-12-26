"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { ScrollReveal } from "./ScrollReveal";
import styles from "./home.module.css";

interface GalleryProps {
  albums: { id: string; title: string; hero_image_url: string }[];
  memberCount: number;
  eventCount: number;
}

const ARCHIVE_FALLBACK = [
  {
    id: "mc",
    title: "Latihan MC",
    tag: "Panggung",
    hero_image_url: "/assets/landing-page/mc-practice.jpg",
  },
  {
    id: "video",
    title: "Produksi konten",
    tag: "Kamera",
    hero_image_url: "/assets/landing-page/content-creator.JPG",
  },
  {
    id: "group",
    title: "Seusai latihan",
    tag: "Komunitas",
    hero_image_url: "/assets/landing-page/gallery-section/networking-session.jpg",
  },
];

export function PortfolioGallerySection({
  albums,
  memberCount,
  eventCount,
}: GalleryProps) {
  const photos = albums.length
    ? albums.slice(0, 3).map((album, idx) => ({
        ...album,
        tag: ["Dokumentasi", "Sesi Latihan", "Komunitas"][idx] || "Galeri",
      }))
    : ARCHIVE_FALLBACK;

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  return (
    <section
      id="portofolio-komunitas"
      className="relative bg-[#1B1B1A] text-[#F1F0EB] border-b border-white/10 scroll-mt-20 overflow-hidden"
    >
      {/* Mag28 Micro Editorial Code-Style Header Strip */}
      <div className="border-b border-white/10 px-6 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.2em] text-[#9F9B91]">
          <span>02 / CATATAN KEGIATAN · ARSIP PANGGUNG</span>
          {memberCount > 0 && eventCount > 0 ? (
            <span className="tabular-nums text-[#F1F0EB]">
              <strong className="text-[var(--community-gold)]">
                {memberCount.toLocaleString("id-ID")}
              </strong>{" "}
              ANGGOTA ·{" "}
              <strong className="text-[var(--community-gold)]">
                {eventCount.toLocaleString("id-ID")}
              </strong>{" "}
              KEGIATAN TERCATAT
            </span>
          ) : (
            <span>BANDUNG · LATIHAN MINGGUAN</span>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-16 md:py-24">
        <ScrollReveal>
          <div className="grid lg:grid-cols-12 gap-6 items-end mb-14 md:mb-20">
            <div className="lg:col-span-8">
              <h2 className={styles.displaySection}>
                <span className={`block ${styles.strokeTextLight}`}>
                  SUASANA RUANGAN
                </span>
                <span className="block text-[#F1F0EB]">
                  BUKAN TEORI
                  <span className="text-[var(--community-gold)]">.</span>
                </span>
              </h2>
            </div>

            <div className="lg:col-span-4 flex flex-col lg:items-end gap-4">
              <p className="text-sm text-[#B8B4AA] leading-relaxed lg:text-right max-w-xs">
                Cuplikan sesi nyata: latihan memegang mikrofon, membawakan acara,
                hingga produksi konten bersama.
              </p>
              <Link
                href="/galeri"
                className={`${styles.link} ${styles.linkOnDark}`}
              >
                <span>Buka semua galeri</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </ScrollReveal>

        {/* Darkroom Editorial Plates (Mag28 Selected Work × Sumslab Corner Ticks) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-7 items-start">
          {photos.map((photo, idx) => {
            const isFocused = hoveredIdx === idx;

            return (
              <ScrollReveal
                key={photo.id}
                delayMs={idx * 90}
                className={idx === 1 ? "md:mt-8" : ""}
              >
                <Link
                  href="/galeri"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx(null)}
                  className={`group block bg-[#121211] text-[#F1F0EB] transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--community-gold)] shadow-[0_28px_60px_-32px_rgba(0,0,0,0.75)] ${
                    styles.photoTrigger
                  } ${isFocused ? styles.cornerTicks : ""}`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0A0A09]">
                    <Image
                      fill
                      unoptimized={!photo.hero_image_url.startsWith("/")}
                      src={photo.hero_image_url}
                      alt={photo.title}
                      sizes="(min-width: 768px) 31vw, 100vw"
                      className={isFocused ? styles.photoFilmWarm : styles.photoFilm}
                    />
                    <span className="absolute top-3.5 left-3.5 px-2.5 py-1 bg-[#0C0C0B]/85 backdrop-blur-sm text-[var(--community-gold)] font-mono text-[9.5px] font-medium uppercase tracking-[0.2em]">
                      0{idx + 1} · {photo.tag}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-4 py-4 border-t border-white/10">
                    <span className="font-display text-lg uppercase tracking-[-0.03em] truncate">
                      {photo.title}
                    </span>
                    <span className="size-9 inline-flex items-center justify-center shrink-0 bg-white/[0.06] text-[#F1F0EB] group-hover:bg-[var(--community-gold)] group-hover:text-[#0D0D0C] transition-colors duration-250">
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
