"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, User } from "lucide-react";
import { ScrollReveal } from "./ScrollReveal";
import styles from "./home.module.css";

export interface PublicTalentSummary {
  id: string;
  username: string;
  displayName: string;
  occupation?: string | null;
  city?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
}

export function TalentSection({ talents }: { talents: PublicTalentSummary[] }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const spotlight = talents[activeIdx] || null;

  return (
    <section
      id="talent"
      className="border-b border-[var(--pk-border)] bg-[var(--pk-canvas)] scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-6 py-16 md:py-24 grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Colossal Mag28 Display + Live Obsidian Spotlight */}
        <ScrollReveal className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          <div>
            <p className={styles.label}>05 / Talent</p>
            <h2 className={`${styles.displaySection} text-[var(--pk-ink)] mt-3 mb-4`}>
              <span className="block">SIAPA YANG</span>
              <span className={`block ${styles.strokeTextInk}`}>COCOK</span>
              <span className="block">
                UNTUK ACARAMU
                <span className="text-[var(--community-gold)]">?</span>
              </span>
            </h2>
            <p className="max-w-sm text-sm sm:text-base leading-relaxed text-[var(--pk-ink-2)]">
              Ceritakan tema dan siapa saja yang akan hadir. Tim kami bisa
              membantu memilih MC, moderator, atau pembicara dari member aktif.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-5">
              <Link className={styles.link} href="/kolaborasi">
                <span>Hubungi tim</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <Link className={styles.link} href="/talent">
                <span>Lihat semua talent</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Sharp Obsidian Spotlight Preview Plate */}
          {spotlight && (
            <div
              className={`${styles.cornerTicks} hidden lg:block bg-[#0C0C0B] text-[#F1F0EB] border border-white/15 p-5 shadow-[0_26px_58px_-28px_rgba(13,13,12,0.52)] transition-all`}
              aria-live="polite"
            >
              <div className="flex items-center gap-4">
                <div className="relative size-16 overflow-hidden bg-[#22211E] shrink-0 border border-white/15">
                  {spotlight.avatarUrl ? (
                    <Image
                      unoptimized
                      src={spotlight.avatarUrl}
                      fill
                      sizes="64px"
                      alt={spotlight.displayName}
                      className="object-cover"
                    />
                  ) : (
                    <div className="size-full grid place-items-center text-[#B7B3A8]">
                      <User size={24} aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--community-gold)] block">
                    @{spotlight.username}
                  </span>
                  <strong className="font-display text-base uppercase tracking-[-0.02em] block truncate mt-0.5">
                    {spotlight.displayName}
                  </strong>
                  <span className="text-xs text-[#B7B3A8] block truncate">
                    {[spotlight.occupation, spotlight.city]
                      .filter(Boolean)
                      .join(" · ") || "Member Panggung Kreator"}
                  </span>
                </div>
              </div>

              {spotlight.bio && (
                <p className="text-xs text-[#D6D2C7] leading-relaxed mt-4 line-clamp-2 border-t border-white/10 pt-3">
                  {spotlight.bio}
                </p>
              )}

              <Link
                href={`/talent/${spotlight.username}`}
                className="mt-4 inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[var(--community-gold)] hover:underline underline-offset-4"
              >
                <span>Buka profil lengkap</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>
          )}
        </ScrollReveal>

        {/* Right: Hairline Directory Ledger */}
        <ScrollReveal delayMs={100} className="lg:col-span-7">
          {talents.length === 0 ? (
            <div className={`${styles.editorialCard} ${styles.cornerTicks} p-10 text-center space-y-3`}>
              <div className="size-12 border border-[var(--pk-border)] bg-[var(--pk-well)] mx-auto grid place-items-center text-[var(--pk-ink-2)]">
                <User size={22} aria-hidden="true" />
              </div>
              <p className="font-display text-lg uppercase tracking-[-0.02em] text-[var(--pk-ink)]">
                Direktori talent sedang diperbarui
              </p>
              <p className="text-xs sm:text-sm text-[var(--pk-ink-2)] max-w-sm mx-auto leading-relaxed">
                Hubungi tim kami untuk rekomendasi MC, moderator, atau pembicara
                yang sesuai kebutuhan acaramu.
              </p>
            </div>
          ) : (
            <div className="border-t border-[var(--pk-border-strong)]">
              {talents.map((t, idx) => {
                const isSelected = idx === activeIdx;
                return (
                  <Link
                    key={t.id}
                    href={`/talent/${t.username}`}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onFocus={() => setActiveIdx(idx)}
                    className={`group flex items-center gap-4 border-b border-[var(--pk-border)] px-4 py-4 transition-colors duration-250 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--pk-ink)] ${
                      isSelected
                        ? "bg-[var(--pk-surface)] lg:bg-[var(--pk-ink)] lg:text-[var(--pk-canvas)]"
                        : "hover:bg-[var(--pk-surface)]"
                    }`}
                  >
                    <span
                      className={`font-mono text-[10.5px] font-semibold w-6 shrink-0 ${
                        isSelected
                          ? "lg:text-[var(--community-gold)] text-[var(--pk-ink-muted)]"
                          : "text-[var(--pk-ink-muted)]"
                      }`}
                    >
                      0{idx + 1}
                    </span>

                    <div className="relative size-12 sm:size-14 overflow-hidden bg-[var(--pk-well)] shrink-0 border border-current/15">
                      {t.avatarUrl ? (
                        <Image
                          unoptimized
                          src={t.avatarUrl}
                          fill
                          sizes="56px"
                          alt=""
                          className={`object-cover transition-all duration-300 ${
                            isSelected ? "grayscale-0" : "grayscale group-hover:grayscale-0"
                          }`}
                        />
                      ) : (
                        <div className="size-full grid place-items-center opacity-60">
                          <User size={18} aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <strong className="font-display text-sm sm:text-base uppercase tracking-[-0.02em] block truncate">
                        {t.displayName}
                      </strong>
                      <span
                        className={`block text-xs sm:text-sm truncate mt-0.5 ${
                          isSelected
                            ? "text-[var(--pk-ink-2)] lg:text-[#C6C2B8]"
                            : "text-[var(--pk-ink-2)]"
                        }`}
                      >
                        {[t.occupation, t.city].filter(Boolean).join(" · ") ||
                          `@${t.username}`}
                      </span>
                    </div>

                    <span
                      className={`size-9 inline-flex items-center justify-center shrink-0 transition-transform duration-250 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                        isSelected
                          ? "lg:bg-[var(--community-gold)] lg:text-[#0D0D0C] bg-[var(--pk-well)]"
                          : "bg-[var(--pk-well)]/70"
                      }`}
                    >
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </ScrollReveal>
      </div>
    </section>
  );
}
