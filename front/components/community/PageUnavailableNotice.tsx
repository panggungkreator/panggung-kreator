import React from "react";
import Link from "next/link";
import { ArrowLeft, Wrench } from "lucide-react";

interface PageUnavailableNoticeProps {
  pageTitle: string;
  message?: string;
}

export function PageUnavailableNotice({
  pageTitle,
  message,
}: PageUnavailableNoticeProps) {
  const displayMessage =
    message?.trim() ||
    "Mohon maaf, halaman ini sedang dalam tahap pembaruan atau sementara tidak tersedia. Silakan kembali lagi nanti.";

  return (
    <section
      aria-labelledby="page-unavailable-heading"
      className="min-h-[72vh] flex items-center justify-center px-6 py-24 bg-white dark:bg-[#18181b] text-[#18181b] dark:text-[#fafafa]"
    >
      <div className="max-w-lg w-full border border-current/15 rounded-2xl p-8 sm:p-10 text-center space-y-6 bg-black/[0.02] dark:bg-white/[0.02]">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 flex items-center justify-center">
          <Wrench size={22} aria-hidden="true" />
        </div>

        <div className="space-y-2.5">
          <span className="inline-block font-mono text-[10px] font-bold uppercase tracking-[0.22em] px-3 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
            Halaman Tidak Tersedia
          </span>
          <h1
            id="page-unavailable-heading"
            className="text-2xl sm:text-3xl font-black tracking-tight"
          >
            Halaman {pageTitle} Sedang Dinonaktifkan
          </h1>
          <p className="text-sm leading-relaxed opacity-75">
            {displayMessage}
          </p>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#18181b] text-white dark:bg-white dark:text-[#18181b] text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-opacity"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
