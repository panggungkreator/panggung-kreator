"use client";

import React from "react";
import {
  Globe,
  Users,
  Calendar,
  Mic2,
  Handshake,
  Info,
  ExternalLink,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import type { PublicPagesVisibilitySettings } from "@/lib/actions/settings-actions";

interface PublicPagesPanelProps {
  value: PublicPagesVisibilitySettings;
  onChange: (value: PublicPagesVisibilitySettings) => void;
}

type BooleanPageKey =
  | "page_tentang_enabled"
  | "page_acara_enabled"
  | "page_talent_enabled"
  | "page_kolaborasi_enabled";

const PAGES_CONFIG: Array<{
  key: BooleanPageKey;
  title: string;
  route: string;
  description: string;
  icon: React.ElementType;
}> = [
  {
    key: "page_tentang_enabled",
    title: "Komunitas (Tentang)",
    route: "/tentang",
    description: "Halaman profil komunitas, visi, sejarah, dan tim Panggung Kreator.",
    icon: Users,
  },
  {
    key: "page_acara_enabled",
    title: "Acara",
    route: "/acara",
    description: "Katalog agenda, workshop, kelas online, dan detail pendaftaran acara.",
    icon: Calendar,
  },
  {
    key: "page_talent_enabled",
    title: "Performer (Talent)",
    route: "/talent",
    description: "Direktori performer publik beserta halaman profil karya masing-masing.",
    icon: Mic2,
  },
  {
    key: "page_kolaborasi_enabled",
    title: "Kerja Sama (Kolaborasi)",
    route: "/kolaborasi",
    description: "Halaman informasi kemitraan untuk venue, kampus, brand, dan media.",
    icon: Handshake,
  },
];

export default function PublicPagesPanel({
  value,
  onChange,
}: PublicPagesPanelProps) {
  const togglePage = (key: BooleanPageKey) => {
    onChange({
      ...value,
      [key]: !value[key],
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-bg-card border border-border-default rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
        {/* PANEL HEADER */}
        <div className="flex items-start justify-between gap-4 border-b border-border-default/60 pb-5">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-bg-well border border-border-default rounded-xl text-text-primary">
              <Globe size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-text-primary">
                Pengaturan Halaman Publik
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Aktifkan atau nonaktifkan halaman website publik. Halaman yang berstatus <strong>OFF</strong> akan menampilkan pesan pemberitahuan kepada pengunjung.
              </p>
            </div>
          </div>
        </div>

        {/* PAGE TOGGLES */}
        <div className="space-y-3">
          {PAGES_CONFIG.map((page) => {
            const isEnabled = value[page.key];
            const Icon = page.icon;

            return (
              <div
                key={page.key}
                onClick={() => togglePage(page.key)}
                className="p-4 bg-bg-well/60 border border-border-default rounded-xl flex items-center justify-between gap-4 hover:border-text-primary/40 transition-all cursor-pointer select-none"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="p-2 bg-bg-well border border-border-default rounded-lg text-text-primary shrink-0">
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-text-primary">
                        {page.title}
                      </span>
                      <a
                        href={page.route}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 text-[10px] font-mono text-text-muted hover:text-text-primary transition-colors"
                      >
                        <span>{page.route}</span>
                        <ExternalLink size={10} />
                      </a>
                    </div>
                    <span className="text-[11px] text-text-secondary block mt-0.5">
                      {page.description}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  {isEnabled ? (
                    <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      Aktif (ON)
                    </span>
                  ) : (
                    <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                      Nonaktif (OFF)
                    </span>
                  )}

                  <Switch
                    checked={isEnabled}
                    onCheckedChange={() => togglePage(page.key)}
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* CUSTOM NOTICE MESSAGE */}
        <div className="space-y-2 pt-3 border-t border-border-default/60">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-xs font-bold text-text-primary">
              Pesan Pemberitahuan Saat Halaman OFF
            </label>
            <span className="text-[10px] font-mono text-text-muted">
              {value.unavailable_message.length}/400
            </span>
          </div>
          <textarea
            rows={3}
            maxLength={400}
            value={value.unavailable_message}
            onChange={(e) =>
              onChange({
                ...value,
                unavailable_message: e.target.value,
              })
            }
            placeholder="Mohon maaf, halaman ini sedang dalam tahap pembaruan atau sementara tidak tersedia. Silakan kembali lagi nanti."
            className="w-full bg-bg-well border border-border-default rounded-xl p-3.5 text-xs text-text-primary focus:outline-none focus:border-text-primary resize-none leading-relaxed"
          />
          <p className="text-[11px] text-text-secondary">
            Pesan ini akan tampil otomatis pada halaman mana pun yang berstatus <strong>Nonaktif (OFF)</strong>.
          </p>
        </div>

        {/* INFO BOX */}
        <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl text-xs text-blue-600 dark:text-blue-400 flex items-start gap-3">
          <Info size={16} className="shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Data Tetap Aman</p>
            <p className="text-blue-600/90 dark:text-blue-400/90 leading-relaxed">
              Menonaktifkan halaman hanya menutup akses sementara di sisi publik dan menampilkan pemberitahuan di atas — tidak menghapus data acara, performer, maupun mitra. Tautan tiket peserta yang sudah membayar tetap dapat diakses.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
