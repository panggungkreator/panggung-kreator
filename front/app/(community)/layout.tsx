import React from "react";
import Header from "@/components/community/Header";
import Footer from "@/components/community/Footer";
import { CommunityMain } from "@/components/community/CommunityMain";
import { ThemeFab } from "@/components/community/ThemeFab";
import { getPublicPagesVisibilitySettingsAction } from "@/lib/actions/settings-actions";

export default async function CommunityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pageVisibility = await getPublicPagesVisibilitySettingsAction();

  return (
    <div className="pk-shell bg-[var(--pk-canvas)] text-[var(--pk-ink)] transition-colors duration-300 min-h-screen flex flex-col font-sans selection:bg-[var(--community-gold)] selection:text-[#0E0E10]">
      <Header pageVisibility={pageVisibility} />

      <CommunityMain>{children}</CommunityMain>

      <Footer pageVisibility={pageVisibility} />

      <ThemeFab />
    </div>
  );
}
