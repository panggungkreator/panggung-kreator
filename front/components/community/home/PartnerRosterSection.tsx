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
  if (partners.length === 0) {
    return null;
  }

  return (
    <section
      id="mitra-kami"
      aria-labelledby="partner-roster-heading"
      className={`${styles.rosterSec} scroll-mt-24`}
    >
      <div className={styles.wrap}>
        <div className={styles.rosterHeadCentered}>
          <h2 id="partner-roster-heading" className={styles.rosterTitle}>
            Mitra, brand, &amp; kafe{" "}
            <span className={styles.mutedTone}>yang pernah berkolaborasi.</span>
          </h2>
        </div>

        <div
          className={styles.rosterStrip}
          data-count={partners.length <= 3 ? String(partners.length) : "many"}
        >
          {partners.map((partner) => {
            const href = getPartnerHref(partner);
            const inner = partner.logo_url ? (
              <PartnerLogoImage
                key={partner.logo_url}
                src={partner.logo_url}
                alt={partner.name}
                width={260}
                height={96}
                className={styles.rosterLogoImg}
              />
            ) : (
              <span className={styles.rosterWordmark}>{partner.name}</span>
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
                className={styles.rosterLogoItem}
              >
                {inner}
              </div>
            );
          })}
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
