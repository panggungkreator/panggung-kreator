import React from "react";
import { Building2, MapPin } from "lucide-react";
import type { PerformerExperienceItem } from "@/lib/performers/public-profile";
import styles from "./profile.module.css";

interface ExperienceListProps {
  experiences: PerformerExperienceItem[];
  hasError: boolean;
}

const MONTH_FORMATTER = new Intl.DateTimeFormat("id-ID", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatSingleDate(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^\d{4}$/.test(trimmed)) return trimmed;

  const isoMatch = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = isoMatch[3] ? Number(isoMatch[3]) : 1;
    const date = new Date(Date.UTC(year, month, day));
    if (!Number.isNaN(date.getTime())) {
      return MONTH_FORMATTER.format(date);
    }
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return MONTH_FORMATTER.format(parsed);
  }
  return trimmed;
}

export function formatExperiencePeriod(
  startDate: string,
  endDate: string | null,
  isCurrent: boolean
): string {
  const start = formatSingleDate(startDate);
  if (isCurrent) {
    return start ? `${start} - Sekarang` : "Sekarang";
  }
  const end = endDate ? formatSingleDate(endDate) : "";
  if (start && end) return `${start} - ${end}`;
  return start || end;
}

export function ExperienceList({ experiences, hasError }: ExperienceListProps) {
  return (
    <section className={styles.section} aria-labelledby="performer-experience-heading">
      <div className={styles.sectionHeader}>
        <h2 id="performer-experience-heading" className={styles.sectionTitle}>
          Pengalaman
        </h2>
        {!hasError && experiences.length > 0 && (
          <span className={styles.sectionCount}>{experiences.length} pengalaman</span>
        )}
      </div>

      {hasError ? (
        <div className={styles.stateBox} role="alert">
          <p className={styles.stateBody}>
            Bagian pengalaman belum dapat dimuat saat ini. Muat ulang halaman untuk mencoba lagi.
          </p>
        </div>
      ) : experiences.length === 0 ? (
        <div className={styles.stateBox}>
          <p className={styles.stateBody}>Belum ada pengalaman publik yang dicantumkan.</p>
        </div>
      ) : (
        <ol className={styles.experienceList}>
          {experiences.map((exp) => {
            const period = formatExperiencePeriod(exp.startDate, exp.endDate, exp.isCurrent);
            return (
              <li key={exp.id} className={styles.experienceItem}>
                <div className={styles.expPeriodCol}>
                  {period && <span className={styles.expPeriod}>{period}</span>}
                  {exp.isCurrent && <span className={styles.currentBadge}>Sekarang</span>}
                </div>

                <div className={styles.expBody}>
                  <h3 className={styles.expRole}>{exp.role}</h3>
                  <div className={styles.expMeta}>
                    <span className={styles.expMetaItem}>
                      <Building2 size={15} aria-hidden="true" />
                      <span>{exp.institution}</span>
                    </span>
                    {exp.location && (
                      <span className={styles.expMetaItem}>
                        <MapPin size={15} aria-hidden="true" />
                        <span>{exp.location}</span>
                      </span>
                    )}
                  </div>
                  {exp.description && <p className={styles.expDescription}>{exp.description}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
