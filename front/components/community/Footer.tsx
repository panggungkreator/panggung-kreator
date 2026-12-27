import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUp, Mail, MessageCircle } from "lucide-react";
import { FooterCopyEmail } from "./FooterCopyEmail";
import type { HeaderPageVisibility } from "./Header";

const PAGE_LINKS: ReadonlyArray<{
  label: string;
  href: string;
  visibilityKey?: keyof HeaderPageVisibility;
}> = [
  { label: "Beranda", href: "/" },
  { label: "Tentang", href: "/tentang", visibilityKey: "page_tentang_enabled" },
  { label: "Acara", href: "/acara", visibilityKey: "page_acara_enabled" },
  { label: "Galeri", href: "/galeri" },
  { label: "Kolaborasi", href: "/kolaborasi", visibilityKey: "page_kolaborasi_enabled" },
  { label: "Performer", href: "/talent", visibilityKey: "page_talent_enabled" },
  { label: "Registrasi", href: "/registration" },
];

const ECOSYSTEM_LINKS = [
  { label: "Media Kit", href: "/media-kit", external: false },
  { label: "Portal Member", href: "/myprofile", external: false },
  {
    label: "Platform Akademi",
    href: "https://akademi.panggungkreator.web.id",
    external: true,
  },
] as const;

function InstagramIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export default function Footer({
  pageVisibility,
}: {
  pageVisibility?: HeaderPageVisibility;
} = {}) {
  const visiblePageLinks = PAGE_LINKS.filter((link) =>
    link.visibilityKey && pageVisibility
      ? pageVisibility[link.visibilityKey] !== false
      : true
  );

  return (
    <footer className="bg-[#0B0B0C] text-[#F4F4F5] border-t border-white/12 min-h-[100svh] flex flex-col justify-between overflow-hidden">
      <div className="max-w-[var(--pk-max-width)] w-full mx-auto px-[var(--pk-gutter)] pt-12 sm:pt-16 pb-8 flex-1 flex flex-col justify-between gap-8">
        {/* Internal Divider Grid (no outer box, uniform background) */}
        <div>
          {/* Row 1: Brand + Primary CTA */}
          <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-white/12">
            <div className="lg:col-span-6 pb-8 lg:pb-10 lg:pr-10 lg:border-r border-white/12 flex flex-col justify-between gap-5">
              <Link href="/" className="inline-block w-fit">
                <Image
                  unoptimized
                  src="/assets/panggung-kreator-logo-dark.webp"
                  alt="Panggung Kreator"
                  width={220}
                  height={88}
                  className="h-14 sm:h-16 w-auto object-contain"
                />
              </Link>
              <p className="text-[13.5px] leading-relaxed text-[#A1A1AA] max-w-[44ch] m-0">
                Komunitas pengembangan diri berbasis praktik untuk melatih
                mental, Public Speaking, Content Creation, dan Personal Branding
                di Bandung.
              </p>
            </div>

            <div className="lg:col-span-6 pt-8 lg:pt-0 pb-8 lg:pb-10 lg:pl-10 border-t lg:border-t-0 border-white/12 flex flex-col justify-between gap-6">
              <h2 className="font-[family-name:var(--font-display)] text-[clamp(1.6rem,2.7vw,2.35rem)] font-bold leading-[1.12] tracking-[-0.03em] text-white max-w-[22ch] m-0">
                Punya pertanyaan atau ide kolaborasi? Hubungi kami
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/kolaborasi"
                  className="group inline-flex items-center gap-2 max-[720px]:w-full"
                >
                  <span className="inline-flex items-center justify-center min-h-[46px] max-[720px]:flex-1 px-6 rounded-full bg-[#E8C025] text-[#0E0E10] text-[13px] font-bold tracking-[0.02em] group-hover:bg-[#F2CE46] transition-colors">
                    Hubungi kami
                  </span>
                  <span
                    aria-hidden="true"
                    className="size-[46px] rounded-full bg-[#E8C025] text-[#0E0E10] inline-flex items-center justify-center group-hover:bg-[#F2CE46] transition-all duration-200 group-hover:translate-x-0.5"
                  >
                    <ArrowRight size={16} strokeWidth={2.3} />
                  </span>
                </Link>
              </div>
            </div>
          </div>

          {/* Row 2: 3 Columns with internal vertical dividers only */}
          <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-white/12">
            {/* Box 1: Navigasi */}
            <div className="md:col-span-5 py-8 lg:py-10 md:pr-8 lg:pr-10">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-white mt-0 mb-5">
                Navigasi
              </h3>
              <ul className="grid grid-cols-2 gap-x-6 gap-y-3 list-none p-0 m-0 text-[12.5px] font-semibold uppercase tracking-[0.08em]">
                {visiblePageLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-[#A1A1AA] hover:text-[#E8C025] transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Box 2: Ekosistem */}
            <div className="md:col-span-3 py-8 lg:py-10 md:px-8 lg:px-10 flex flex-col justify-between gap-6">
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-white mt-0 mb-5">
                  Ekosistem
                </h3>
                <ul className="space-y-3 list-none p-0 m-0 text-[12.5px] font-semibold uppercase tracking-[0.08em]">
                  {ECOSYSTEM_LINKS.map((link) => (
                    <li key={link.label}>
                      {link.external ? (
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#A1A1AA] hover:text-[#E8C025] transition-colors"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <Link
                          href={link.href}
                          className="text-[#A1A1AA] hover:text-[#E8C025] transition-colors"
                        >
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href="#"
                className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[#71717A] hover:text-white transition-colors w-fit"
              >
                <span>Kembali ke atas</span>
                <ArrowUp size={13} strokeWidth={2.2} aria-hidden="true" />
              </a>
            </div>

            {/* Box 3: Kontak & Sosial */}
            <div className="md:col-span-4 py-8 lg:py-10 md:pl-8 lg:pl-10">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-white mt-0 mb-5">
                Kontak &amp; Sosial
              </h3>
              <ul className="space-y-3 list-none p-0 m-0 text-[12.5px] font-semibold tracking-[0.04em]">
                <li>
                  <a
                    href="https://instagram.com/panggungkreator"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2.5 text-[#A1A1AA] hover:text-[#E8C025] transition-colors"
                  >
                    <InstagramIcon />
                    <span>@PANGGUNGKREATOR</span>
                  </a>
                </li>
                <li>
                  <a
                    href="https://wa.me/6287823239575"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2.5 text-[#A1A1AA] hover:text-[#E8C025] transition-colors"
                  >
                    <MessageCircle
                      size={14}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>0878-2323-9575</span>
                  </a>
                </li>
                <li>
                  <a
                    href="mailto:panggungkreator.idn@gmail.com"
                    className="inline-flex items-center gap-2.5 text-[#A1A1AA] hover:text-[#E8C025] transition-colors break-all"
                  >
                    <Mail
                      size={14}
                      strokeWidth={2}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                    <span>PANGGUNGKREATOR.IDN@GMAIL.COM</span>
                  </a>
                </li>
              </ul>
              <FooterCopyEmail email="panggungkreator.idn@gmail.com" />
            </div>
          </div>
        </div>

        {/* Giant Editorial Statement */}
        <div
          aria-hidden="true"
          className="py-4 sm:py-6 font-[family-name:var(--font-display)] text-[clamp(1.25rem,5.9vw,5.4rem)] font-extrabold leading-[0.95] tracking-[-0.035em] text-white/22 text-center select-none whitespace-nowrap"
        >
          ONE STAGE ONE PROGRESS
        </div>

        {/* Bottom Legal, Copyright & Tagline */}
        <div className="pt-5 border-t border-white/12 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[12.5px] text-[#A1A1AA]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span>
              © {new Date().getFullYear()} Panggung Kreator. Bandung, Indonesia.
            </span>
            <Link
              href="/privacy"
              className="hover:text-white transition-colors"
            >
              Kebijakan Privasi
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Syarat &amp; Ketentuan
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 text-[13px] font-semibold">
            <span className="text-white">Mari Bertumbuh Bersama.</span>
            <span className="text-[#E8C025]">#OneStageOneProgress</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
