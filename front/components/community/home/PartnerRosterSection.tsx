"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import { PartnerLogoImage } from "@/components/partners/PartnerLogoImage";
import type { HomePartnerHighlight } from "@/lib/events/home-agenda";
import styles from "./home.module.css";

interface PartnerRosterSectionProps {
  partners: HomePartnerHighlight[];
}

function getPartnerHref(partner: HomePartnerHighlight): string | null {
  const raw = partner.website_url || partner.instagram_url || "";
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://${raw}`;
}

export function PartnerRosterSection({ partners }: PartnerRosterSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (partners.length === 0) {
    return null;
  }

  const splitIndex = Math.ceil(partners.length / 2);
  const rowOne = partners.slice(0, splitIndex);
  const rowTwo = partners.length > 1 ? partners.slice(splitIndex) : [];

  const renderMarqueeRow = (
    items: HomePartnerHighlight[],
    direction: "right" | "left"
  ) => {
    if (items.length === 0) return null;
    // Pastikan track cukup panjang agar loop selalu mulus di berbagai lebar layar mobile
    const baseItems = items.length < 4 ? [...items, ...items] : items;
    const durationSec = Math.max(18, baseItems.length * 4);

    return (
      <div className={styles.rosterMarqueeViewport}>
        <div
          className={`${styles.rosterMarqueeTrack} ${
            direction === "right"
              ? styles.rosterMarqueeRight
              : styles.rosterMarqueeLeft
          }`}
          style={{ "--marquee-duration": `${durationSec}s` } as React.CSSProperties}
        >
          {[0, 1].map((copyIdx) => (
            <div
              key={copyIdx}
              className={styles.rosterMarqueeGroup}
              aria-hidden={copyIdx === 1}
            >
              {baseItems.map((partner, idx) => {
                const href = getPartnerHref(partner);
                const content = partner.logo_url ? (
                  <PartnerLogoImage
                    src={partner.logo_url}
                    alt={copyIdx === 1 ? "" : partner.name}
                    width={160}
                    height={56}
                    className={styles.rosterMarqueeLogo}
                    darkWhiteClassName={styles.rosterLogoDarkWhite}
                    darkWhiteMode={partner.logo_dark_white ?? null}
                  />
                ) : (
                  <span className={styles.rosterWordmark}>{partner.name}</span>
                );

                if (href) {
                  return (
                    <a
                      key={`${copyIdx}-${partner.id}-${idx}`}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      tabIndex={copyIdx === 1 ? -1 : undefined}
                      title={partner.name}
                      aria-label={copyIdx === 1 ? undefined : partner.name}
                      className={styles.rosterMarqueeItem}
                    >
                      {content}
                    </a>
                  );
                }

                return (
                  <div
                    key={`${copyIdx}-${partner.id}-${idx}`}
                    title={partner.name}
                    className={styles.rosterMarqueeItem}
                  >
                    {content}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <section
      ref={sectionRef}
      id="mitra-kami"
      aria-labelledby="partner-roster-heading"
      data-visible={isVisible ? "true" : "false"}
      className={`${styles.rosterSec} scroll-mt-24`}
    >
      <div className={styles.wrap}>
        <div className={styles.rosterHeadCentered}>
          <h2 id="partner-roster-heading" className={styles.rosterTitle}>
            Mitra, brand, &amp; kafe{" "}
            <span className={styles.mutedTone}>yang pernah berkolaborasi.</span>
          </h2>
        </div>

        {/* Desktop Grid */}
        <div
          className={styles.rosterStrip}
          data-count={partners.length <= 3 ? String(partners.length) : "many"}
        >
          {partners.map((partner, index) => {
            const href = getPartnerHref(partner);
            const itemStyle = {
              "--roster-i": index,
            } as React.CSSProperties;

            const inner = (
              <>
                {partner.logo_url ? (
                  <PartnerLogoImage
                    src={partner.logo_url}
                    alt={partner.name}
                    width={220}
                    height={80}
                    className={styles.rosterLogoImg}
                    darkWhiteClassName={styles.rosterLogoDarkWhite}
                    darkWhiteMode={partner.logo_dark_white ?? null}
                  />
                ) : (
                  <span className={styles.rosterWordmark}>{partner.name}</span>
                )}
                <span className={styles.rosterLogoTooltip} aria-hidden="true">
                  {partner.name}
                </span>
              </>
            );

            if (href) {
              return (
                <a
                  key={partner.id}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={partner.name}
                  aria-label={partner.name}
                  style={itemStyle}
                  className={styles.rosterLogoItem}
                >
                  {inner}
                </a>
              );
            }

            return (
              <div
                key={partner.id}
                title={partner.name}
                style={itemStyle}
                className={styles.rosterLogoItem}
              >
                {inner}
              </div>
            );
          })}
        </div>

        {/* Mobile Dual-Row Marquee (Baris 1 → kanan, Baris 2 → kiri) */}
        <div className={styles.rosterMarquee}>
          {renderMarqueeRow(rowOne, "right")}
          {renderMarqueeRow(rowTwo, "left")}
        </div>

        <div className={styles.rosterScrollCueWrap}>
          <a href="#kolaborasi-mitra" className={styles.rosterScrollCue}>
            <span>Ingin berkolaborasi bersama kami?</span>
            <span className={styles.rosterScrollArrow} aria-hidden="true">
              <ArrowDown size={15} strokeWidth={2.2} />
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
