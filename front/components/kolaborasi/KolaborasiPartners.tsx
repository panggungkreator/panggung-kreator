"use client";

import React, { useState } from "react";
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
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const id of initialFailedLogoIds) {
      init[id] = true;
    }
    return init;
  });

  if (status !== "ok" || partners.length === 0) {
    return null;
  }

  return (
    <section
      id="mitra-terverifikasi"
      aria-labelledby="kolaborasi-partners-heading"
      className={styles.partnersSection}
    >
      <div className={styles.wrap}>
        <div className={styles.partnersHead}>
          <h2 id="kolaborasi-partners-heading" className={styles.h2}>
            Mitra kami
          </h2>
        </div>

        <ul
          className={styles.partnerStrip}
          data-count={partners.length <= 3 ? String(partners.length) : "many"}
        >
          {partners.map((partner) => {
            const safeHref = resolveSafePartnerHref(partner);
            const showLogo = Boolean(partner.logo_url && !failedLogos[partner.id]);

            const content = showLogo && partner.logo_url ? (
              <span className={styles.partnerLogoWrap}>
                <PartnerLogoImage
                  key={partner.logo_url}
                  src={partner.logo_url}
                  alt={partner.name}
                  width={240}
                  height={112}
                  loading="lazy"
                  className={styles.partnerLogo}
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
            );

            return (
              <li key={partner.id} className={styles.partnerItem}>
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
                  <div title={partner.name}>{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
