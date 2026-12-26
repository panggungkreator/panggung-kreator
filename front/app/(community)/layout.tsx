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
    <div className="pk-shell [--community-gold:#E8C025] [--community-gold-hover:#D4AE1B] [--pk-gold-line:rgba(232,192,37,0.38)] [--pk-canvas:#FFFFFF] [--pk-surface:#F5F5F7] [--pk-well:#ECECEF] [--pk-ink:#0E0E10] [--pk-ink-2:#52525B] [--pk-ink-muted:#767680] [--pk-border:#E4E4E7] [--pk-border-strong:#18181B] [--pk-obsidian:#0B0B0C] [--pk-obsidian-card:#151518] [--pk-obsidian-ink:#F4F4F5] [--pk-obsidian-muted:#A1A1AA] dark:[--pk-canvas:#0B0B0C] dark:[--pk-surface:#131316] dark:[--pk-well:#1F1F23] dark:[--pk-ink:#F4F4F5] dark:[--pk-ink-2:#A1A1AA] dark:[--pk-ink-muted:#8B8B96] dark:[--pk-border:rgba(255,255,255,0.12)] dark:[--pk-border-strong:#F4F4F5] dark:[--pk-obsidian:#060607] dark:[--pk-obsidian-card:#151518] bg-[var(--pk-canvas)] text-[var(--pk-ink)] transition-colors duration-300 min-h-screen flex flex-col font-sans selection:bg-[var(--community-gold)] selection:text-[#0E0E10]">
      <Header />

      <CommunityMain>{children}</CommunityMain>

      <Footer />

      <ThemeFab />
    </div>
  );
}
