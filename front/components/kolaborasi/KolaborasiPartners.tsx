"use client";

import React, { useEffect, useRef, useState } from "react";
import { PartnerLogoImage } from "@/components/partners/PartnerLogoImage";
import {
  resolveSafePartnerHref,
  type HomePartnerHighlight,
} from "@/lib/partners/partner-links";
import styles from "./kolaborasi.module.css";

interface KolaborasiPartnersProps {
  status: "ok" | "error";
  partners: HomePartnerHighlight[];
  initialFailedLogoIds?: string[];
}

export function KolaborasiPartners({
  status,
  partners,
  initialFailedLogoIds = [],
}: KolaborasiPartnersProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const id of initialFailedLogoIds) {
      init[id] = true;
    }
    return init;
  });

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

  if (status !== "ok" || partners.length === 0) {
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
    const baseItems = items.length < 4 ? [...items, ...items] : items;
    const durationSec = Math.max(18, baseItems.length * 4);

    return (
      <div className={styles.partnerMarqueeViewport}>
        <div
          className={`${styles.partnerMarqueeTrack} ${
            direction === "right"
              ? styles.partnerMarqueeRight
              : styles.partnerMarqueeLeft
          }`}
          style={{ "--marquee-duration": `${durationSec}s` } as React.CSSProperties}
        >
          {[0, 1].map((copyIdx) => (
            <div
              key={copyIdx}
              className={styles.partnerMarqueeGroup}
              aria-hidden={copyIdx === 1}
            >
              {baseItems.map((partner, idx) => {
                const safeHref = resolveSafePartnerHref(partner);
                const showLogo = Boolean(partner.logo_url && !failedLogos[partner.id]);

                const content = showLogo && partner.logo_url ? (
                  <PartnerLogoImage
                    src={partner.logo_url}
                    alt={copyIdx === 1 ? "" : partner.name}
                    width={184}
                    height={56}
                    loading="lazy"
                    className={styles.partnerMarqueeLogo}
                    darkWhiteClassName={styles.partnerLogoDarkWhite}
                    darkWhiteMode={partner.logo_dark_white ?? null}
                    onError={() =>
                      setFailedLogos((prev) => ({
                        ...prev,
                        [partner.id]: true,
                      }))
                    }
                  />
                ) : (
                  <span className={styles.partnerWordmark}>{partner.name}</span>
                );

                if (safeHref) {
                  return (
                    <a
                      key={`${copyIdx}-${partner.id}-${idx}`}
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      tabIndex={copyIdx === 1 ? -1 : undefined}
                      title={partner.name}
                      aria-label={copyIdx === 1 ? undefined : `${partner.name} (buka di tab baru)`}
                      className={styles.partnerMarqueeItem}
                    >
                      {content}
                    </a>
                  );
                }

                return (
                  <div
                    key={`${copyIdx}-${partner.id}-${idx}`}
                    title={partner.name}
                    className={styles.partnerMarqueeItem}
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
      id="mitra-terverifikasi"
      aria-labelledby="kolaborasi-partners-heading"
      data-visible={isVisible ? "true" : "false"}
      className={styles.partnersSection}
    >
      <div className={styles.wrap}>
        <div className={styles.partnersHead}>
          <h2 id="kolaborasi-partners-heading" className={styles.h2}>
            Mitra kami
          </h2>
        </div>

        {/* Desktop Grid */}
        <ul
          className={styles.partnerStrip}
          data-count={partners.length <= 3 ? String(partners.length) : "many"}
        >
          {partners.map((partner, index) => {
            const safeHref = resolveSafePartnerHref(partner);
            const showLogo = Boolean(partner.logo_url && !failedLogos[partner.id]);
            const itemStyle = {
              "--partner-i": index,
            } as React.CSSProperties;

            const content = (
              <>
                {showLogo && partner.logo_url ? (
                  <span className={styles.partnerLogoWrap}>
                    <PartnerLogoImage
                      src={partner.logo_url}
                      alt={partner.name}
                      width={220}
                      height={80}
                      loading="lazy"
                      className={styles.partnerLogo}
                      darkWhiteClassName={styles.partnerLogoDarkWhite}
                      darkWhiteMode={partner.logo_dark_white ?? null}
                      onError={() =>
                        setFailedLogos((prev) => ({
                          ...prev,
                          [partner.id]: true,
                        }))
                      }
                    />
                  </span>
                ) : (
                  <span className={styles.partnerWordmark}>{partner.name}</span>
                )}
                <span className={styles.partnerLogoTooltip} aria-hidden="true">
                  {partner.name}
                </span>
              </>
            );

            return (
              <li
                key={partner.id}
                style={itemStyle}
                className={styles.partnerItem}
              >
                {safeHref ? (
                  <a
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={partner.name}
                    aria-label={`${partner.name} (buka di tab baru)`}
                    className={styles.partnerLink}
                  >
                    {content}
                  </a>
                ) : (
                  <div title={partner.name} className={styles.partnerStatic}>
                    {content}
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        {/* Mobile Dual-Row Marquee (Baris 1 → kanan, Baris 2 → kiri) */}
        <div className={styles.partnerMarquee}>
          {renderMarqueeRow(rowOne, "right")}
          {renderMarqueeRow(rowTwo, "left")}
        </div>
      </div>
    </section>
  );
}
