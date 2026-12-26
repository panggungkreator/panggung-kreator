import { formatWibSchedule } from "@/lib/events/public-catalog";
import type { HomeAgendaState } from "@/lib/events/home-agenda";
import { HeroPhotoDeck } from "./HeroPhotoDeck";
import styles from "./home.module.css";

interface HeroIntroSectionProps {
  agenda: HomeAgendaState;
}

export function HeroIntroSection({ agenda }: HeroIntroSectionProps) {
  const featuredEvent =
    agenda.status === "events" ? agenda.composition.items[0] : null;
  const heroFeaturedEvent = featuredEvent
    ? {
        slug: featuredEvent.slug,
        title: featuredEvent.title,
        scheduleLabel: formatWibSchedule(
          featuredEvent.eventDate,
          featuredEvent.startTime,
          featuredEvent.endTime
        ),
      }
    : null;

  return (
    <section
      id="hero-section"
      aria-labelledby="hero-heading"
      className={styles.heroWrap}
    >
      <div className={styles.wrap}>
        <div className={styles.hcHeroLayout}>
          <div className={styles.hcTop}>
            <div className={styles.hcHeadingGroup}>
              <p className={styles.hcEyebrow}>
                Komunitas Panggung Kreator - Bandung
              </p>
              <h1 id="hero-heading" className={styles.hcH1}>
                <span className={styles.hcH1Line1}>Temukan panggungmu,</span>
                <br />
                <span className={`${styles.mutedTone} ${styles.hcH1Line2}`}>
                  bangun{" "}
                  <span className={styles.stabilo}>kepercayaan diri</span> lewat
                  praktik nyata.
                </span>
              </h1>
            </div>

            <div className={styles.hcTopCopy}>
              <p className={`${styles.pLead} ${styles.hcLead}`}>
                Komunitas pengembangan diri di Bandung untuk Public Speaking,
                Content Creation, dan Personal Branding lewat workshop, webinar,
                dan latihan terstruktur.
              </p>

              <div className={styles.hcBtns}>
                <a
                  href="#membership"
                  className={`${styles.btn} ${styles.btnInk}`}
                >
                  Gabung Membership
                </a>
                <a
                  href="#program"
                  className={`${styles.btn} ${styles.btnOutline}`}
                >
                  Jelajahi program
                </a>
              </div>
            </div>
          </div>

          <div className={styles.hcStage}>
          <div className={styles.hcAnnotation} aria-hidden="true">
            <span>bukan cuma Open Mic</span>
            <svg width="36" height="22" viewBox="0 0 38 24" fill="none">
              <path
                d="M3 5 C 16 4, 26 9, 29 20"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d="M23 16 L 29.5 21 L 33 14"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <HeroPhotoDeck featuredEvent={heroFeaturedEvent} />
          </div>
        </div>
      </div>
    </section>
  );
}
