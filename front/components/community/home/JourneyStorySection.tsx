"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import styles from "./home.module.css";

interface JourneyStep {
  num: string;
  nodeLabel: string;
  shortLabel: string;
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
}

const JOURNEY_STEPS: JourneyStep[] = [
  {
    num: "01",
    nodeLabel: "01 · Datang & Bergabung",
    shortLabel: "Datang",
    title: "Datang & Bergabung",
    description:
      "Masuk komunitas, rasakan atmosfer suportif, dan mulailah dengan menjadi penonton Open Mic pertama.",
    imageSrc: "/assets/landing-page/journey-section/01-datng-duduk.jpg",
    imageAlt: "Peserta baru datang dan menyimak suasana komunitas",
  },
  {
    num: "02",
    nodeLabel: "02 · Berani Tampil",
    shortLabel: "Tampil",
    title: "Berani Tampil",
    description:
      "Pertama kali naik panggung mini untuk melatih keberanian dasar berbicara langsung di depan orang.",
    imageSrc: "/assets/landing-page/journey-section/02-berani-tampil.jpg",
    imageAlt: "Anggota mulai mengambil giliran pertama naik panggung mini",
  },
  {
    num: "03",
    nodeLabel: "03 · Evaluasi & Bertumbuh",
    shortLabel: "Evaluasi",
    title: "Evaluasi & Bertumbuh",
    description:
      "Menerima feedback terstruktur, mengikuti kelas intensif mingguan, dan membangun kemampuan teknis.",
    imageSrc: "/assets/landing-page/journey-section/03-evaluasi.jpg",
    imageAlt: "Sesi evaluasi dan feedback terstruktur di kelas mingguan",
  },
  {
    num: "04",
    nodeLabel: "04 · Menjadi Performer",
    shortLabel: "Performer",
    title: "Menjadi Performer",
    description:
      "Percaya diri tampil di berbagai sesi, membangun portofolio bicara, dan merintis karier kreatif.",
    imageSrc: "/assets/landing-page/journey-section/04-tampilaja.jpg",
    imageAlt: "Anggota tampil percaya diri sebagai performer di depan audiens",
  },
];

export function JourneyStorySection() {
  const runwayRef = useRef<HTMLElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [railPct, setRailPct] = useState(8);

  useEffect(() => {
    let ticking = false;

    const updateFromScroll = () => {
      ticking = false;
      const el = runwayRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const travel = el.offsetHeight - window.innerHeight;
      if (travel <= 0) return;

      const prog = Math.min(1, Math.max(0, -rect.top / travel));
      setRailPct(Math.max(6, Math.round(prog * 100)));
      const nextIdx = Math.min(3, Math.floor(prog * 4));
      setActiveIdx((prev) => (prev === nextIdx ? prev : nextIdx));
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateFromScroll);
      }
    };

    const initRaf = window.requestAnimationFrame(updateFromScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(initRaf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const handleSelectStep = (idx: number) => {
    setActiveIdx(idx);
    const el = runwayRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const travel = el.offsetHeight - window.innerHeight;
    if (travel <= 0) return;
    const targetProgress = (idx + 0.18) / JOURNEY_STEPS.length;
    window.scrollTo({
      top: top + travel * targetProgress,
      behavior: "smooth",
    });
  };

  return (
    <section
      ref={runwayRef}
      id="journey"
      aria-label="Alur bertumbuh anggota"
      className={styles.journeyRunway}
    >
      <div className={styles.journeySticky}>
        <div className={styles.wrap}>
          <div className={styles.journeyTopRow}>
            <div>
              <h2 className={styles.h2Ed}>
                Setiap panggung adalah
                <br />
                <span className={styles.mutedTone}>sebuah kemajuan.</span>
              </h2>
            </div>
            <span className={`${styles.tnum} ${styles.scrollMeter}`}>
              PHASE 0{activeIdx + 1} / 04 · SCROLL UNTUK LANJUT
            </span>
          </div>

          <div
            className={styles.jTimelineRail}
            role="tablist"
            aria-label="Tahapan perjalanan anggota"
          >
            <div className={styles.jRailBg} aria-hidden="true" />
            <div
              className={styles.jRailFill}
              style={{ width: `${railPct}%` }}
              aria-hidden="true"
            />
            {JOURNEY_STEPS.map((step, idx) => {
              const isActive = idx === activeIdx;
              const isReached = idx <= activeIdx;
              return (
                <button
                  key={step.num}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectStep(idx)}
                  className={`${styles.jNodeBtn} ${
                    isReached ? styles.jNodeReached : ""
                  } ${isActive ? styles.jNodeActive : ""}`}
                >
                  <span className={styles.jNodeDesktopLabel}>
                    {step.nodeLabel}
                  </span>
                  <span className={styles.jNodeMobileLabel}>
                    <span className={`${styles.jNodeMobileNum} ${styles.tnum}`}>
                      {step.num}
                    </span>
                    <span>{step.shortLabel}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className={styles.storyViewport}>
            {JOURNEY_STEPS.map((step, idx) => {
              const isActive = idx === activeIdx;
              const isPast = idx < activeIdx;
              return (
                <article
                  key={step.num}
                  className={`${styles.storyPane} ${
                    isActive ? styles.storyPaneActive : ""
                  } ${isPast ? styles.storyPanePast : ""}`}
                >
                  <div className={styles.storyPhotoWrap}>
                    <Image
                      src={step.imageSrc}
                      alt={step.imageAlt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 48vw"
                    />
                  </div>

                  <div className={styles.storyCalloutBox}>
                    <span className={`${styles.storyStepNum} ${styles.tnum}`}>
                      {step.num}
                    </span>
                    <h3 className={styles.storyTitle}>{step.title}</h3>
                    <p className={styles.storyDesc}>{step.description}</p>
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
