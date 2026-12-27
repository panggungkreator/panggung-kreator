"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Check } from "lucide-react";
import { KOLABORASI_ANCHORS, partnerPaths } from "./content";
import styles from "./kolaborasi.module.css";

function ChapterPhoto({ photo }: { photo: (typeof partnerPaths)[number]["photo"] }) {
  return (
    <Image
      src={photo.src}
      alt={photo.alt}
      width={photo.width}
      height={photo.height}
      sizes="(max-width: 760px) calc(100vw - 44px), (max-width: 1280px) 49vw, 620px"
      className={styles.chapterPhoto}
    />
  );
}

export default function KolaborasiPartnerTypeSection() {
  const chapterLinksRef = useRef<HTMLUListElement>(null);
  const chaptersRef = useRef<HTMLDivElement>(null);
  const [activeChapter, setActiveChapter] = useState<string>(partnerPaths[0].id);

  useEffect(() => {
    const chapters = chaptersRef.current?.querySelectorAll("article");
    if (!chapters?.length) return;

    let frame = 0;
    const scheduleUpdate = () => {
      if (frame) return;

      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const readingLine = Math.max(100, window.innerHeight * 0.38);
        let current = chapters[0];

        for (const chapter of chapters) {
          if (chapter.getBoundingClientRect().top > readingLine) break;
          current = chapter;
        }

        setActiveChapter(current.id);
      });
    };

    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, []);

  const activeIndex = partnerPaths.findIndex(({ id }) => id === activeChapter);

  useEffect(() => {
    const rail = chapterLinksRef.current;
    const link = rail?.querySelector('[aria-current="location"]');
    if (!rail || !link || rail.scrollWidth <= rail.clientWidth) return;

    const railBox = rail.getBoundingClientRect();
    const linkBox = link.getBoundingClientRect();
    if (linkBox.left >= railBox.left && linkBox.right <= railBox.right) return;

    rail.scrollTo({
      left: rail.scrollLeft + linkBox.left - railBox.left - (rail.clientWidth - linkBox.width) / 2,
    });
  }, [activeChapter]);

  return (
    <section
      id={KOLABORASI_ANCHORS.partnerPaths}
      aria-labelledby="kolaborasi-paths-heading"
      className={styles.section}
    >
      <div className={`${styles.wrap} ${styles.pathsLayout}`}>
        <div className={styles.chapterIndex}>
          <h2 id="kolaborasi-paths-heading" className={styles.h2}>Empat jalur kemitraan</h2>
          <div className={styles.stickyStage}>
            {partnerPaths.map(({ id, photo }) => (
              <figure key={id} data-active={id === activeChapter} aria-hidden={id !== activeChapter}>
                <ChapterPhoto photo={photo} />
                <figcaption>{photo.caption}</figcaption>
              </figure>
            ))}
          </div>
          <nav className={styles.chapterNav} aria-label="Jalur kerja sama">
            <ul ref={chapterLinksRef} data-lenis-prevent-horizontal>
              {partnerPaths.map((path) => (
                <li key={path.id}>
                  <a
                    href={`#${path.id}`}
                    aria-current={activeChapter === path.id ? "location" : undefined}
                    onClick={(event) => {
                      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
                      document.getElementById(path.id)?.focus({ preventScroll: true });
                    }}
                  >
                    <span>{path.title}</span>
                    <Check size={16} strokeWidth={2.6} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
            <div className={styles.chapterProgress} aria-hidden="true">
              {partnerPaths.map(({ id }, index) => (
                <span key={id} data-reached={index <= activeIndex} />
              ))}
            </div>
          </nav>
        </div>

        <div ref={chaptersRef}>
          {partnerPaths.map((path) => (
            <article
              key={path.id}
              id={path.id}
              tabIndex={-1}
              className={styles.chapter}
              aria-labelledby={`${path.id}-heading`}
            >
              <header>
                <p className={styles.chapterType}>{path.title}</p>
                <h3 id={`${path.id}-heading`} className={styles.h3}>{path.headline}</h3>
                <p className={styles.chapterIntro}>{path.intro}</p>
              </header>

              <figure className={styles.chapterFigure}>
                <div className={styles.chapterPhotoWrap}>
                  <ChapterPhoto photo={path.photo} />
                </div>
                <figcaption>{path.photo.caption}</figcaption>
              </figure>

              <dl className={styles.chapterDetails}>
                <div>
                  <dt>Bentuk kolaborasi</dt>
                  <dd>{path.format}</dd>
                </div>
                <div>
                  <dt>Untuk memulai</dt>
                  <dd>{path.brief}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
