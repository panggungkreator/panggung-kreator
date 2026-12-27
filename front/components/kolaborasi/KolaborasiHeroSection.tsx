import React from "react";
import Image from "next/image";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { KOLABORASI_HERO, KOLABORASI_WHATSAPP_HREF } from "./content";
import styles from "./kolaborasi.module.css";

export default function KolaborasiHeroSection() {
  const { photo } = KOLABORASI_HERO;

  return (
    <section className={styles.hero} aria-labelledby="kolaborasi-hero-heading">
      <div className={`${styles.wrap} ${styles.heroGrid}`}>
        <div className={styles.heroCopy}>
          <h1 id="kolaborasi-hero-heading" className={styles.h1}>
            {KOLABORASI_HERO.titleMain}{" "}
            <span>{KOLABORASI_HERO.titleMuted}</span>
          </h1>
          <p className={styles.lead}>{KOLABORASI_HERO.lead}</p>
          <div className={styles.heroActions}>
            <a href={KOLABORASI_WHATSAPP_HREF} target="_blank" rel="noopener noreferrer" className={styles.btnGold}>
              Hubungi tim
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>
            <a href={KOLABORASI_HERO.ctaHref} className={styles.heroExplore}>
              {KOLABORASI_HERO.ctaLabel}
              <ArrowDown size={17} aria-hidden="true" />
            </a>
          </div>
        </div>

        <figure className={styles.heroPhotoWrap}>
          <Image
            src={photo.src}
            alt={photo.alt}
            width={photo.width}
            height={photo.height}
            fetchPriority="high"
            loading="eager"
            sizes="(max-width: 760px) calc(100vw - 44px), (max-width: 1280px) 53vw, 630px"
            className={styles.heroPhoto}
          />
          <figcaption>{photo.caption}</figcaption>
        </figure>
      </div>
    </section>
  );
}
