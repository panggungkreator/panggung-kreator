import React from "react";
import Header from "@/components/community/Header";
import Footer from "@/components/community/Footer";
import { CommunityMain } from "@/components/community/CommunityMain";
import { ThemeFab } from "@/components/community/ThemeFab";

export default function CommunityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="pk-shell bg-[var(--pk-canvas)] text-[var(--pk-ink)] transition-colors duration-300 min-h-screen flex flex-col font-sans selection:bg-[var(--community-gold)] selection:text-[#0E0E10]">
      <Header />

      <CommunityMain>{children}</CommunityMain>

      <Footer />

      <ThemeFab />
    </div>
  );
}
