"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { ScrollReveal } from "./ScrollReveal";
import styles from "./home.module.css";

const FIRST_WEEK_STEPS = [
  {
    num: "01",
    title: "Masuk grup WhatsApp",
    summary:
      "Begitu membership aktif, kamu langsung masuk ke grup komunitas untuk melihat jadwal sesi mingguan dan kenalan dengan member lain.",
  },
  {
    num: "02",
    title: "Pilih satu sesi terdekat",
    summary:
      "Tentukan malam latihan yang cocok dengan waktumu. Kamu bebas datang menyimak dulu atau langsung mendaftar giliran bicara.",
  },
  {
    num: "03",
    title: "Bawa satu cerita pendek",
    summary:
      "Coba Open Mic, berlatih jadi MC, atau minta masukan untuk konten pertamamu di depan teman-teman yang saling mendukung.",
  },
] as const;

export function MembershipSection({
  startingPriceLabel,
}: {
  startingPriceLabel: string;
}) {
  const [activeStep, setActiveStep] = useState(0);

  return (
    <section
      id="membership"
      className={`${styles.obsidianStage} ${styles.obsidianGrid} border-b border-white/10 scroll-mt-20`}
    >
      <div className="max-w-7xl mx-auto px-6 py-20 md:py-28 relative z-10">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          {/* Left: Colossal Mag28 Display + Fluid Borderless Gold CTA */}
          <ScrollReveal className="lg:col-span-6 space-y-6">
            <p className={`${styles.label} ${styles.labelOnDark}`}>
              03 / Membership
            </p>
            <h2 className={`${styles.displaySection} text-[#F1F0EB]`}>
              <span className="block">MAU LATIHAN</span>
              <span className={`block ${styles.strokeTextLight}`}>BARENG</span>
              <span className={`${styles.highlightBlock} mt-1`}>
                SETIAP MINGGU?
              </span>
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#C6C2B8] max-w-lg">
              Setelah membership aktif, masuk ke grup WhatsApp untuk melihat
              jadwal latihan. Pilih satu sesi dan bawa cerita pendek. Kamu bisa
              mencoba Open Mic, berlatih jadi MC, atau minta masukan untuk
              konten pertamamu.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-3">
              <Link
                href="/registration"
                className="inline-flex items-center gap-2.5 px-7 py-4 bg-[var(--community-gold)] text-[#0D0D0C] font-bold text-xs uppercase tracking-[0.14em] hover:bg-[#F1F0EB] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.988] transition-all duration-250"
              >
                <span>Jadi member</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <span className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#D7D3C9] px-4 py-3.5 border border-white/15 bg-white/[0.03]">
                {startingPriceLabel}
              </span>
            </div>
          </ScrollReveal>

          {/* Right: Sumslab Corner-Ticked Obsidian First-Week Journey Ledger */}
          <ScrollReveal delayMs={120} className="lg:col-span-6">
            <div
              className={`${styles.cornerTicks} border border-white/15 bg-[#151513]/95 p-5 sm:p-7 shadow-[0_28px_64px_-28px_rgba(0,0,0,0.85)]`}
            >
              <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-white/10">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#B7B3A8]">
                  Alur Minggu Pertamamu
                </span>
                <span className="font-mono text-[10.5px] font-semibold text-[var(--community-gold)]">
                  0{activeStep + 1} / 0{FIRST_WEEK_STEPS.length}
                </span>
              </div>

              <div
                className="divide-y divide-white/10 border-y border-white/10"
                role="tablist"
                aria-label="Alur minggu pertama member"
              >
                {FIRST_WEEK_STEPS.map((step, idx) => {
                  const active = idx === activeStep;
                  return (
                    <button
                      key={step.num}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveStep(idx)}
                      className={`w-full text-left py-4 px-3.5 sm:px-4 transition-[background-color,border-color] duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--community-gold)] ${
                        active
                          ? "bg-[#22211D] border-l-2 border-l-[var(--community-gold)]"
                          : "bg-transparent hover:bg-white/[0.03]"
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <span
                          className={`size-8 font-mono text-[11px] font-semibold inline-flex items-center justify-center shrink-0 transition-colors duration-300 ${
                            active
                              ? "bg-[var(--community-gold)] text-[#0D0D0C]"
                              : "bg-white/10 text-[#C6C2B8]"
                          }`}
                        >
                          {step.num}
                        </span>
                        <span className="font-bold text-sm sm:text-base text-[#F1F0EB]">
                          {step.title}
                        </span>
                      </div>

                      <div
                        className={styles.accordionPanel}
                        data-open={active ? "true" : "false"}
                      >
                        <div className={styles.accordionInner}>
                          <p className="text-xs sm:text-sm text-[#C6C2B8] leading-relaxed pt-3 pl-11">
                            {step.summary}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
