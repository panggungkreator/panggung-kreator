import home from "@/components/community/home/home.module.css";
import styles from "@/components/tentang/tentang.module.css";
import TentangHeroSection from "@/components/tentang/TentangHeroSection";
import TentangAboutSection from "@/components/tentang/TentangAboutSection";
import TentangHistorySection from "@/components/tentang/TentangHistorySection";
import TentangPhilosophySection from "@/components/tentang/TentangPhilosophySection";
import TentangVisionSection from "@/components/tentang/TentangVisionSection";
import ValuesSection from "@/components/community/ValuesSection";
import TentangTimelineSection from "@/components/tentang/TentangTimelineSection";
import TentangTeamSection from "@/components/tentang/TentangTeamSection";
import TentangCTASection from "@/components/tentang/TentangCTASection";
import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata(
  "/tentang",
  "Tentang Kami",
  "Kenali cerita, visi, dan tim Panggung Kreator, komunitas pengembangan diri berbasis praktik di Bandung.",
);

export default function Page() {
  return (
    <div className={`${home.homeRoot} ${styles.page}`}>
      <TentangHeroSection />
      <TentangAboutSection />
      <TentangHistorySection />
      <TentangPhilosophySection />
      <TentangVisionSection />
      <ValuesSection />
      <TentangTimelineSection />
      <TentangTeamSection />
      <TentangCTASection />
    </div>
  );
}
