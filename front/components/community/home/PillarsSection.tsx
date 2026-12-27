"use client";

import { useStoryTabs } from "./useStoryTabs";
import Image from "next/image";
import styles from "./home.module.css";

interface PillarSlide {
  num: string;
  title: string;
  eyebrow: string;
  story: string;
  practices: string[];
  sketchSrc: string;
  sketchAlt: string;
  sketchCaption: string;
  photoSrc: string;
  photoAlt: string;
  photoTitle: string;
  photoCaption: string;
}

const PILLAR_SLIDES: PillarSlide[] = [
  {
    num: "01",
    title: "Public Speaking",
    eyebrow: "PILAR 01 · TIGA PILAR SETARA",
    story:
      "Dari gugup saat presentasi di kelas atau rapat, sampai nyaman berbicara runtut, artikulatif, dan menghidupkan suasana audiens.",
    practices: [
      "Public Speaking Practice",
      "MC Practice",
      "Voice Over",
      "Open Mic",
    ],
    sketchSrc: "/assets/community/pillars/public-speaking.svg",
    sketchAlt: "Sketsa garis tangan latihan Public Speaking",
    sketchCaption:
      "Mulai dari cerita 1 menit di kelompok kecil, lalu dengarkan bagian mana yang paling diingat temanmu.",
    photoSrc: "/assets/landing-page/public-speaking.jpg",
    photoAlt: "Suasana Public Speaking Practice di Panggung Kreator",
    photoTitle: "Suasana Public Speaking Practice",
    photoCaption:
      "Peserta berlatih presentasi di depan meja kelompok kecil dan langsung mendapat apresiasi hangat.",
  },
  {
    num: "02",
    title: "Content Creation",
    eyebrow: "PILAR 02 · TIGA PILAR SETARA",
    story:
      "Dari ide mentah yang bingung mau dimulai dari mana, sampai luwes berbicara di depan kamera ponsel dan rutin menghasilkan video yang berdampak.",
    practices: [
      "Content Creator Class",
      "Storyboarding",
      "On Camera",
      "News Presenter",
    ],
    sketchSrc: "/assets/community/pillars/content-creation.svg",
    sketchAlt: "Sketsa garis tangan storyboard dan kamera ponsel",
    sketchCaption:
      "Susun adegan pembuka, atur posisi tripod ponselmu, lalu rekam dan uji reaksinya bareng teman.",
    photoSrc: "/assets/landing-page/content-creator.JPG",
    photoAlt: "Anggota merekam konten menggunakan tripod dan mikrofon",
    photoTitle: "Praktik Langsung di Depan Kamera",
    photoCaption:
      "Anggota melatih gestur, artikulasi, dan framing langsung menggunakan ponsel dan mikrofon.",
  },
  {
    num: "03",
    title: "Personal Branding",
    eyebrow: "PILAR 03 · TIGA PILAR SETARA",
    story:
      "Dari sekadar ikut kegiatan, menjadi individu yang jelas karakter dan karyanya hingga siap dikenal lewat direktori Performer dan kolaborasi.",
    practices: [
      "Personal Branding Class",
      "Portofolio Performer",
      "Networking",
      "Kolaborasi",
    ],
    sketchSrc: "/assets/community/pillars/personal-branding.svg",
    sketchAlt: "Sketsa garis tangan berbagi karya Personal Branding",
    sketchCaption:
      "Pilih satu karya yang ingin kamu kenalkan, lalu latih cara menceritakan peranmu di balik karya itu.",
    photoSrc: "/assets/landing-page/personal-branding.jpg",
    photoAlt: "Anggota mengevaluasi citra diri di Personal Branding Class",
    photoTitle: "Membangun Citra & Karya Nyata",
    photoCaption:
      "Anggota saling mengamati, merekam progres, dan merumuskan keunikan diri untuk portofolio profesional.",
  },
];

export function PillarsSection() {
  const { runwayRef, activeIdx, manual, tabProps, panelProps, progress: meterPct } =
    useStoryTabs("pilar", PILLAR_SLIDES.length);

  return (
    <section
      data-manual={manual}
      ref={runwayRef}
      id="pilar"
      aria-label="Tiga pilar komunitas"
      className={styles.pillarsRunway}
    >
      <div className={styles.pillarsSticky}>
        <div className={styles.wrap}>
          <div className={styles.mobileStoryHead}>
            <h2 className={styles.h2Ed}>
              Tiga pilar setara,
              <br />
              <span className={styles.mutedTone}>satu ruang bertumbuh.</span>
            </h2>
          </div>

          <div className={styles.pillarsTopBar}>
            <div
              className={styles.pillarChapterNav}
              role="tablist"
              aria-label="Pilih pilar komunitas"
            >
              {PILLAR_SLIDES.map((slide, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={slide.num}
                    type="button"
                    role="tab"
                    {...tabProps(idx)}
                    className={`${styles.pillarChapBtn} ${
                      isActive ? styles.pillarChapBtnActive : ""
                    }`}
                  >
                    <span className={`${styles.pcNum} ${styles.tnum}`}>
                      {slide.num}
                    </span>
                    <span className={styles.pcLabel}>{slide.title}</span>
                  </button>
                );
              })}
            </div>

            <div className={styles.scrollMeter} aria-hidden="true">
              <span className={styles.tnum}>
                0{activeIdx + 1} / 03
              </span>
              <div className={styles.scrollMeterTrack}>
                <div
                  className={styles.scrollMeterFill}
                  style={{ width: `${meterPct}%` }}
                />
              </div>
              <span>Gulir untuk lanjut</span>
            </div>
          </div>

          <div className={styles.pillarSlidesViewport}>
            {PILLAR_SLIDES.map((slide, idx) => {
              const isActive = idx === activeIdx;
              const isPast = idx < activeIdx;
              return (
                <article
                  key={slide.num}
                  {...panelProps(idx)}
                  className={`${styles.pillarSlide} ${
                    isActive ? styles.pillarSlideActive : ""
                  } ${isPast ? styles.pillarSlidePast : ""}`}
                >
                  <div className={styles.pillarTextCol}>
                    <div className={`${styles.pnBigNum} ${styles.tnum}`}>
                      {slide.eyebrow}
                    </div>
                    <h2 className={styles.pnTitle}>{slide.title}</h2>
                    <p className={styles.pnStory}>{slide.story}</p>

                    <div className={styles.pnPractices}>
                      {slide.practices.map((item) => (
                        <span key={item} className={styles.pnPracticeChip}>
                          {item}
                        </span>
                      ))}
                    </div>

                    <div className={styles.pillarSketchPlate}>
                      <Image
                        src={slide.sketchSrc}
                        alt={slide.sketchAlt}
                        width={260}
                        height={152}
                        unoptimized
                        className={styles.pillarSketchImg}
                      />
                      <div className={styles.pspCaption}>
                        <div>{slide.sketchCaption}</div>
                      </div>
                    </div>
                  </div>

                  <div className={styles.pillarPhotoCol}>
                    <div className={styles.pillarMainPhoto}>
                      <Image
                        src={slide.photoSrc}
                        alt={slide.photoAlt}
                        fill
                        sizes="(max-width: 1024px) 100vw, 48vw"
                      />
                      <div className={styles.pmpCaption}>
                        <strong>{slide.photoTitle}</strong>
                        <span>{slide.photoCaption}</span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
