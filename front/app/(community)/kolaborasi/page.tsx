import React from "react";
import KolaborasiHeroSection from "@/components/kolaborasi/KolaborasiHeroSection";
import { KolaborasiBenefits, KolaborasiEcosystem } from "@/components/kolaborasi/KolaborasiEcosystem";
import KolaborasiPartnerTypeSection from "@/components/kolaborasi/KolaborasiPartnerTypeSection";
import { KolaborasiPartners } from "@/components/kolaborasi/KolaborasiPartners";
import styles from "@/components/kolaborasi/kolaborasi.module.css";
import { listPublicPartners } from "@/lib/partners/public-partners";
import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata(
  "/kolaborasi",
  "Kerja Sama & Kolaborasi",
  "Bentuk kerja sama Panggung Kreator untuk kafe dan venue, kampus, brand, UMKM, media, serta penyelenggara acara di Bandung."
);

export const dynamic = "force-dynamic";

export default async function KolaborasiPage() {
  const partnersResult = await listPublicPartners();

  return (
    <div className={styles.page}>
      <KolaborasiHeroSection />
      <KolaborasiEcosystem />
      <KolaborasiPartnerTypeSection />
      <KolaborasiBenefits />
      <KolaborasiPartners
        status={partnersResult.status}
        partners={partnersResult.partners}
      />
    </div>
  );
}
