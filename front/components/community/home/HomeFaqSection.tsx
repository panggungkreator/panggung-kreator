"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { ScrollReveal } from "./ScrollReveal";
import styles from "./home.module.css";

const FAQ_ITEMS = [
  {
    q: "Bisa ikut kelas tanpa jadi member?",
    a: "Bisa. Daftar sebagai tamu untuk kelas yang kamu pilih. Kalau ingin latihan Open Mic setiap minggu dan bergabung di grup WhatsApp komunitas, kamu bisa mendaftar sebagai member.",
  },
  {
    q: "Apakah ikut kelas otomatis menjadikan saya member?",
    a: "Tidak selalu. Cek keterangan di halaman kelas. Kalau paketnya termasuk membership, kamu akan diminta menyetujui aktivasi saat mendaftar.",
  },
  {
    q: "Di mana saya bisa melihat tiket dan tautan kelas?",
    a: "Setelah pendaftaran atau pembayaran dikonfirmasi, cek email kamu. Buka halaman tiket dari email itu untuk melihat lokasi workshop atau tautan kelas online.",
  },
  {
    q: "Bagaimana jika saya mengalami kendala pembayaran QRIS atau belum masuk grup WhatsApp?",
    a: "Cek status di halaman pesanan atau profil sebelum mencoba membayar lagi. Kalau masih terkendala, hubungi tim kami dan sertakan nomor pesanan.",
  },
];

export function HomeFaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="py-16 md:py-24 px-6 bg-[var(--pk-well)]/55 scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Colossal Mag28 Display + Fluid Obsidian Action Plate */}
        <ScrollReveal className="lg:col-span-5 space-y-6">
          <div>
            <p className={styles.label}>06 / Bantuan</p>
            <h2 className={`${styles.displaySection} text-[var(--pk-ink)] mt-3`}>
              <span className="block">SEBELUM</span>
              <span className={`${styles.highlightBlock} mt-1`}>
                KAMU DATANG.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[var(--pk-ink-2)] leading-relaxed mt-4 max-w-md">
              Jawaban singkat tentang perbedaan ikut kelas, aktivasi membership,
              tiket, dan kendala pendaftaran.
            </p>
          </div>

          <div
            className={`${styles.obsidianStage} ${styles.cornerTicks} border border-white/15 p-6 sm:p-7 space-y-5 shadow-[0_26px_60px_-28px_rgba(13,13,12,0.5)]`}
          >
            <div className="relative z-10 space-y-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--community-gold)] font-semibold">
                Masih Ragu?
              </span>
              <p className="text-sm sm:text-base text-[#E6E2D8] leading-relaxed">
                Bingung memilih ikut kelas terlebih dahulu atau langsung gabung
                menjadi member? Tim kami siap membantu.
              </p>
            </div>

            <div className="relative z-10 flex flex-col sm:flex-row lg:flex-col gap-3">
              <Link
                href="/registration"
                className="inline-flex items-center justify-center gap-2 bg-[var(--community-gold)] hover:bg-[#F1F0EB] text-[#0D0D0C] font-mono text-[11px] font-semibold uppercase tracking-[0.18em] px-6 py-4 transition-colors active:scale-[0.988]"
              >
                <span>Daftar Membership</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
              <Link
                href="/kolaborasi"
                className="inline-flex items-center justify-center gap-2 border border-white/20 text-[#F1F0EB] hover:bg-white hover:text-[#0D0D0C] font-mono text-[11px] font-semibold uppercase tracking-[0.18em] px-6 py-4 transition-colors"
              >
                <span>Hubungi Tim Kami</span>
              </Link>
            </div>
          </div>
        </ScrollReveal>

        {/* Right: Smooth Grid-Row Accordion with Index Numbers */}
        <ScrollReveal
          delayMs={100}
          className="lg:col-span-7 border-t border-[var(--pk-border-strong)]"
        >
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `home-faq-panel-${idx}`;
            return (
              <div
                key={item.q}
                className="border-b border-[var(--pk-border)] py-5 sm:py-6"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-5 text-left cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--pk-ink)]"
                >
                  <span className="flex items-baseline gap-4 min-w-0">
                    <span className="font-mono text-[10.5px] tracking-[0.18em] text-[var(--pk-ink-muted)] shrink-0">
                      0{idx + 1}
                    </span>
                    <span className="font-bold text-base sm:text-lg leading-snug text-[var(--pk-ink)] group-hover:opacity-80 transition-opacity">
                      {item.q}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={`size-10 shrink-0 inline-flex items-center justify-center transition-[background-color,color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isOpen
                        ? "bg-[var(--community-gold)] text-[#0D0D0C]"
                        : "bg-[var(--pk-ink)] text-[var(--community-gold)] group-hover:bg-[var(--community-gold)] group-hover:text-[#0D0D0C]"
                    }`}
                  >
                    <Plus
                      size={17}
                      className={`transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isOpen ? "rotate-45" : "rotate-0"
                      }`}
                    />
                  </span>
                </button>

                <div
                  id={panelId}
                  className={styles.accordionPanel}
                  data-open={isOpen ? "true" : "false"}
                  aria-hidden={!isOpen}
                >
                  <div className={styles.accordionInner}>
                    <p className="pt-3.5 pl-8 pr-12 text-sm sm:text-base text-[var(--pk-ink-2)] leading-relaxed">
                      {item.a}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </ScrollReveal>
      </div>
    </section>
  );
}
