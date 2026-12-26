import { Suspense } from "react";
import { HomeLoading } from "./HomeLoading";
import { loadHomePageData } from "@/lib/events/home-agenda";
import { HeroIntroSection } from "@/components/community/home/HeroIntroSection";
import { ManifestoSection } from "@/components/community/home/ManifestoSection";
import { AdaptiveAgendaSection } from "@/components/community/home/AdaptiveAgendaSection";
import { PillarsSection } from "@/components/community/home/PillarsSection";
import { ActivitiesSection } from "@/components/community/home/ActivitiesSection";
import { JourneyStorySection } from "@/components/community/home/JourneyStorySection";
import { MembershipStudioSection } from "@/components/community/home/MembershipStudioSection";
import { QuoteStorySection } from "@/components/community/home/QuoteStorySection";
import { CommunityGallery } from "@/components/community/home/CommunitySections";
import { JoinAndFaqSection } from "@/components/community/home/JoinAndFaqSection";
import { PartnerRosterSection } from "@/components/community/home/PartnerRosterSection";
import { CollaborationShowcase } from "@/components/community/home/CollaborationShowcase";
import styles from "@/components/community/home/home.module.css";
import {
  publicPageMetadata,
  siteDescription,
  siteLogo,
  siteName,
  siteTitle,
  siteUrl,
} from "@/lib/seo";

export const revalidate = 300;
export const metadata = publicPageMetadata("/", siteTitle, siteDescription);

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      url: `${siteUrl}/`,
      name: siteName,
      inLanguage: "id-ID",
      publisher: { "@id": `${siteUrl}/#organization` },
    },
    {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      url: `${siteUrl}/`,
      name: siteName,
      description: siteDescription,
      logo: `${siteUrl}${siteLogo}`,
      sameAs: ["https://instagram.com/panggungkreator"],
    },
  ],
};

export default function Page() {
  return (
    <Suspense fallback={<HomeLoading />}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const { agenda, partners, featuredPartner, membershipRegistrationOpen } =
    await loadHomePageData();

  return (
    <div className={styles.homeRoot}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <HeroIntroSection agenda={agenda} />

      <ManifestoSection />

      <AdaptiveAgendaSection agenda={agenda} />

      <PillarsSection />

      <ActivitiesSection />

      <JourneyStorySection />

      <MembershipStudioSection
        membershipRegistrationOpen={membershipRegistrationOpen}
      />

      <CommunityGallery />

      <JoinAndFaqSection />

      <QuoteStorySection />

      <PartnerRosterSection partners={partners} />

      <CollaborationShowcase featuredPartner={featuredPartner} />
    </div>
  );
}
