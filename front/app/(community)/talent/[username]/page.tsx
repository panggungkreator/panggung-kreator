import React, { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { publicPageMetadata } from "@/lib/seo";
import { getPerformer } from "@/lib/performers/queries";
import { normalizeUsername } from "@/lib/performers/public-profile";
import { buildDirectoryHref, readDirectoryQuery } from "@/lib/performers/filter";
import { getPublicPagesVisibilitySettingsAction } from "@/lib/actions/settings-actions";
import { PageUnavailableNotice } from "@/components/community/PageUnavailableNotice";
import { ProfileHeader } from "./ProfileHeader";
import { ExperienceList } from "./ExperienceList";
import { PortfolioClient } from "./PortfolioClient";
import styles from "./profile.module.css";

export const dynamic = "force-dynamic";

const getCachedPerformer = cache(async (normalizedUsername: string) => {
  return getPerformer(normalizedUsername);
});

interface TalentDetailPageProps {
  params: Promise<{ username: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  params,
}: TalentDetailPageProps): Promise<Metadata> {
  const { username: rawUsername } = await params;
  const normalizedUsername = normalizeUsername(rawUsername);

  if (!normalizedUsername) {
    return publicPageMetadata(
      "/talent",
      "Performer tidak ditemukan",
      "Telusuri direktori Performer Panggung Kreator berdasarkan nama, kota, dan bidang keahlian."
    );
  }

  const result = await getCachedPerformer(normalizedUsername);
  if (result.status === "missing") {
    return {
      ...publicPageMetadata(
        "/talent",
        "Performer tidak ditemukan",
        "Telusuri direktori Performer Panggung Kreator berdasarkan nama, kota, dan bidang keahlian."
      ),
      robots: { index: false, follow: false },
    };
  }

  if (result.status !== "ok") {
    return {
      ...publicPageMetadata(
        `/talent/${normalizedUsername}`,
        "Profil Performer",
        "Profil Performer komunitas Panggung Kreator."
      ),
      robots: { index: false, follow: false },
    };
  }

  const { performer } = result;
  const summaryParts = [performer.occupation, performer.city].filter(Boolean);
  const description =
    performer.bio?.split(/\r?\n/)[0]?.slice(0, 155) ||
    (summaryParts.length > 0
      ? `Profil Performer ${performer.displayName} (${summaryParts.join(" · ")}) di Panggung Kreator.`
      : `Profil Performer ${performer.displayName} di Panggung Kreator.`);

  // URL kanonis selalu tanpa parameter pencarian
  return publicPageMetadata(
    `/talent/${performer.username}`,
    `${performer.displayName} · Performer`,
    description
  );
}

export default async function TalentDetailPage({
  params,
  searchParams,
}: TalentDetailPageProps) {
  const pageSettings = await getPublicPagesVisibilitySettingsAction();
  if (!pageSettings.page_talent_enabled) {
    return (
      <PageUnavailableNotice
        pageTitle="Performer"
        message={pageSettings.unavailable_message}
      />
    );
  }

  const [{ username: rawUsername }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams ? searchParams : Promise.resolve(undefined),
  ]);

  const normalizedUsername = normalizeUsername(rawUsername);
  if (!normalizedUsername) {
    notFound();
  }

  const query = readDirectoryQuery(resolvedSearchParams);
  const backHref = buildDirectoryHref(query);
  const result = await getCachedPerformer(normalizedUsername);

  if (result.status === "missing") {
    notFound();
  }

  if (result.status === "error") {
    return (
      <div className={styles.page}>
        <div className={styles.wrap}>
          <div className={`${styles.stateBox} ${styles.stateBoxCentered}`} role="alert">
            <h1 className={styles.stateTitle}>Profil Performer belum dapat dimuat</h1>
            <p className={styles.stateBody}>
              Terjadi gangguan saat mengambil data profil ini. Silakan muat ulang halaman atau
              kembali ke direktori Performer.
            </p>
            <div className={styles.stateActions}>
              <a
                href={`/talent/${encodeURIComponent(normalizedUsername)}`}
                className={styles.ctaButton}
              >
                <RotateCcw size={16} aria-hidden="true" />
                <span>Coba lagi</span>
              </a>
              <Link href={backHref} className={styles.outlineButton}>
                <ArrowLeft size={16} aria-hidden="true" />
                <span>Kembali ke Direktori Performer</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { performer } = result;

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <ProfileHeader performer={performer} backHref={backHref} />
        <ExperienceList
          experiences={performer.experiences}
          hasError={performer.experiencesError}
        />
        <PortfolioClient
          items={performer.portfolio}
          hasError={performer.portfolioError}
        />
      </div>
    </div>
  );
}
