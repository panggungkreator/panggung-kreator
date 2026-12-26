"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { HomeGalleryAlbum } from "@/lib/events/home-agenda";
import styles from "./home.module.css";

interface CommunityLifeSectionProps {
  albums: HomeGalleryAlbum[];
}

function formatAlbumDate(dateStr?: string | null): string | null {
  if (!dateStr) return null;
  const parsed = new Date(`${dateStr}T00:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}

const FALLBACK_PHOTOS = [
  {
    src: "/assets/landing-page/public-speaking.jpg",
    alt: "Seorang anggota memaparkan cerita di meja diskusi sementara teman-teman bertepuk tangan menyimak",
    caption: "Diskusi dan latihan berbicara bersama anggota di Bandung",
    isLocal: true,
  },
  {
    src: "/assets/landing-page/gallery-section/content-creator-class.jpg",
    alt: "Layar ponsel saat merekam video dalam kelas konten",
    caption: "Menyiapkan dan mencoba merekam ide konten bersama",
    isLocal: true,
  },
] as const;

export function CommunityLifeSection({ albums }: CommunityLifeSectionProps) {
  const [focusedPhoto, setFocusedPhoto] = useState<0 | 1>(0);
  const [enableFocusShift, setEnableFocusShift] = useState(false);
  const photo0Ref = useRef<HTMLElement | null>(null);
  const photo1Ref = useRef<HTMLElement | null>(null);

  // Keep the opening photograph tied to the story, even when album covers are posters.
  const primaryPhoto = FALLBACK_PHOTOS[0];
  const album = albums.find(({ title, hero_image_url }) =>
    hero_image_url && /open mic|sharing session|workshop|networking|kelas|gathering/i.test(title)
  );
  const secondaryPhoto = album
    ? {
        src: album.hero_image_url,
        alt: album.title,
        caption: [album.title, formatAlbumDate(album.event_date)].filter(Boolean).join(" · "),
        isLocal: album.hero_image_url.startsWith("/"),
      }
    : FALLBACK_PHOTOS[1];

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
    if (prefersReduced || !isDesktop) return;

    const rafEnable = window.requestAnimationFrame(() =>
      setEnableFocusShift(true)
    );

    let rafId: number | null = null;
    const onScroll = () => {
      rafId = null;
      const el1 = photo1Ref.current;
      if (!el1) return;
      const rect = el1.getBoundingClientRect();
      const triggerLine = window.innerHeight * 0.62;
      setFocusedPhoto(rect.top <= triggerLine ? 1 : 0);
    };

    const schedule = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(onScroll);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafEnable);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section
      id="cerita"
      aria-label="Kehidupan komunitas Panggung Kreator"
      className={`${styles.sectionSpace} scroll-mt-24`}
    >
      {/* Jangkar cadangan agar tautan lama #portofolio-komunitas tetap menuju dokumentasi */}
      <div id="portofolio-komunitas" className="scroll-mt-24" />

      <div className={styles.container}>
        {/* Paragraf pembuka lebar melanjutkan panorama hero (tanpa judul tambahan) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          <div className="lg:col-span-9">
            <p className={styles.leadNarrative}>
              Kalau idemu masih setengah jadi, bawa saja.
            </p>
          </div>
        </div>

        {/* Komposisi editorial asimetris: dua aktivitas berbeda di ketinggian berbeda */}
        <div className="mt-10 sm:mt-14 lg:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <figure
            ref={photo0Ref}
            data-focus={
              !enableFocusShift || focusedPhoto === 0 ? "active" : "muted"
            }
            className={`${styles.lifePhotoFigure} lg:col-span-7`}
          >
            <div className={`${styles.editorialPhotoFrame} aspect-[4/3]`}>
              <Image
                src={primaryPhoto.src}
                alt={primaryPhoto.alt}
                fill
                unoptimized={!primaryPhoto.isLocal}
                sizes="(min-width: 1024px) 56vw, 100vw"
                className="object-cover object-[50%_25%]"
              />
            </div>
            <figcaption className="mt-3 text-sm text-[var(--home-ink-muted)] leading-snug">
              {primaryPhoto.caption}
            </figcaption>
          </figure>

          <div className="lg:col-span-5 lg:mt-8 space-y-8">
            <p className={styles.bodyCopy}>
              Ceritakan ke teman di sebelahmu, lalu tanya bagian mana yang paling dia ingat. Jawabannya bisa jadi pembuka presentasi atau adegan pertama videomu.
            </p>

            <figure
              ref={photo1Ref}
              data-focus={
                !enableFocusShift || focusedPhoto === 1 ? "active" : "muted"
              }
              className={styles.lifePhotoFigure}
            >
              <div className={`${styles.editorialPhotoFrame} aspect-[4/3]`}>
                <Image
                  src={secondaryPhoto.src}
                  alt={secondaryPhoto.alt}
                  fill
                  unoptimized={!secondaryPhoto.isLocal}
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  className="object-cover object-[50%_20%]"
                />
              </div>
              <figcaption className="mt-3 text-sm text-[var(--home-ink-muted)] leading-snug">
                {secondaryPhoto.caption}
              </figcaption>
            </figure>

            <div className="pt-1">
              <Link href="/galeri" className={styles.textLink}>
                Lihat galeri
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
