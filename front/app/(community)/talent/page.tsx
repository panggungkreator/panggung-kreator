import React from "react";
import { publicPageMetadata } from "@/lib/seo";
import { listPerformers } from "@/lib/performers/queries";
import { readDirectoryQuery } from "@/lib/performers/filter";
import { getPublicPagesVisibilitySettingsAction } from "@/lib/actions/settings-actions";
import { PageUnavailableNotice } from "@/components/community/PageUnavailableNotice";
import { DirectoryClient } from "./DirectoryClient";
import styles from "./performer.module.css";

export const metadata = publicPageMetadata(
  "/talent",
  "Temukan Performer",
  "Telusuri direktori Performer Panggung Kreator berdasarkan nama, kota, dan bidang keahlian serta lihat pengalaman dan karya publik mereka."
);

export const dynamic = "force-dynamic";

interface TalentDirectoryPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function TalentDirectoryPage({
  searchParams,
}: TalentDirectoryPageProps) {
  const pageSettings = await getPublicPagesVisibilitySettingsAction();
  if (!pageSettings.page_talent_enabled) {
    return (
      <PageUnavailableNotice
        pageTitle="Performer"
        message={pageSettings.unavailable_message}
      />
    );
  }

  const [resolvedParams, result] = await Promise.all([
    searchParams ? searchParams : Promise.resolve(undefined),
    listPerformers(),
  ]);

  const initialQuery = readDirectoryQuery(resolvedParams);

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <header className={styles.header}>
          <h1 className={styles.title}>
            Temukan <span className={styles.titleMuted}>Performer</span>
          </h1>
          <p className={styles.lead}>
            Cari berdasarkan nama, kota, profesi, atau bidang.
          </p>
        </header>

        <DirectoryClient
          status={result.status}
          performers={result.performers}
          initialQuery={initialQuery}
        />
      </div>
    </div>
  );
}
