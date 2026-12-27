import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Briefcase,
  Coffee,
  GraduationCap,
  Megaphone,
} from "lucide-react";
import type { HomePartnerHighlight } from "@/lib/events/home-agenda";
import styles from "./home.module.css";

interface CollaborationShowcaseProps {
  featuredPartner: HomePartnerHighlight | null;
}

const COLLAB_PATHS = [
  {
    num: "01",
    title: "Kafe & Venue",
    description:
      "Ruang pertemuan rutin mingguan dan co-host acara akrab bersama komunitas kreator Bandung.",
    tags: ["Venue Rutin", "Co-Host Event"],
    Icon: Coffee,
  },
  {
    num: "02",
    title: "Kampus & Institusi",
    description:
      "Workshop public speaking, guest lecture, serta dukungan MC dan pembicara untuk acara kampus.",
    tags: ["Joint Workshop", "Guest Lecture"],
    Icon: GraduationCap,
  },
  {
    num: "03",
    title: "Brand & UMKM",
    description:
      "Kolaborasi konten autentik, sponsorship program, hingga aktivasi produk bersama jaringan kreator.",
    tags: ["Sponsorship", "Konten Kreator"],
    Icon: Briefcase,
  },
  {
    num: "04",
    title: "Media & Event",
    description:
      "Kemitraan liputan, cross-promotion kanal komunitas, dan produksi panggung acara bersama.",
    tags: ["Media Partner", "Joint Event"],
    Icon: Megaphone,
  },
] as const;

export function CollaborationShowcase({
  featuredPartner,
}: CollaborationShowcaseProps) {
  const hasRealPartner =
    Boolean(featuredPartner) &&
    !/lorem ipsum|dummy text/i.test(featuredPartner?.description ?? "");

  return (
    <section
      id="kolaborasi-mitra"
      aria-labelledby="partner-highlight-heading"
      className={`${styles.partnerSec} scroll-mt-24`}
    >
      <div className={styles.wrap}>
        <div className={styles.collabHead}>
          <div className={styles.collabHeadMain}>
            <h2
              id="partner-highlight-heading"
              className={`${styles.h2Ed} ${styles.collabH2}`}
            >
              Bangun panggung bersama
              <br />
              <span className={styles.collabH2Muted}>
                brand, kampus, &amp; ruangmu.
              </span>
            </h2>
          </div>

          <div className={styles.collabHeadAside}>
            <p className={styles.collabLead}>
              Terbuka untuk aktivasi venue, workshop kampus, sponsorship
              program, media partner, hingga kebutuhan performer, MC, dan
              pembicara.
            </p>
            <div className={styles.collabActions}>
              <Link
                href="/kolaborasi"
                className={`${styles.btn} ${styles.btnGold}`}
              >
                <span>Ajukan Kolaborasi</span>
                <ArrowUpRight size={15} strokeWidth={2.3} aria-hidden="true" />
              </Link>
              <Link
                href="/media-kit"
                className={`${styles.btn} ${styles.btnGlass}`}
              >
                <span>Media Kit</span>
              </Link>
            </div>
          </div>
        </div>

        <div className={styles.collabGrid}>
          {COLLAB_PATHS.map(({ num, title, description, tags, Icon }) => (
            <article key={num} className={styles.collabCard}>
              <div className={styles.collabCardTop}>
                <span className={`${styles.collabNum} ${styles.tnum}`}>
                  {num}
                </span>
                <span className={styles.collabIconBox} aria-hidden="true">
                  <Icon size={17} strokeWidth={1.75} />
                </span>
              </div>

              <div className={styles.collabCardBody}>
                <h3 className={styles.collabCardTitle}>{title}</h3>
                <p className={styles.collabCardDesc}>{description}</p>
              </div>

              <div className={styles.collabTagRow}>
                {tags.map((tag) => (
                  <span key={tag} className={styles.collabTag}>
                    {tag}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>

        {hasRealPartner && featuredPartner && (
          <div className={styles.collabSpotlight}>
            <div className={styles.collabSpotlightCopy}>
              <span className={styles.collabSpotlightLabel}>
                Kolaborasi Terkini
              </span>
              <h3 className={styles.collabSpotlightTitle}>
                Bersama {featuredPartner.name}
              </h3>
              <p className={styles.collabSpotlightDesc}>
                {featuredPartner.description}
              </p>
            </div>

            {featuredPartner.logo_url && (
              <div className={styles.collabSpotlightLogo}>
                <Image
                  unoptimized
                  src={featuredPartner.logo_url}
                  alt={featuredPartner.name}
                  width={160}
                  height={60}
                  className="h-11 w-auto object-contain"
                />
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
