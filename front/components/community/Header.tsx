"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { ThemeFab } from "@/components/community/ThemeFab";

type NavVisibilityKey =
  | "page_tentang_enabled"
  | "page_acara_enabled"
  | "page_talent_enabled"
  | "page_kolaborasi_enabled";

export interface HeaderPageVisibility {
  page_tentang_enabled: boolean;
  page_acara_enabled: boolean;
  page_talent_enabled: boolean;
  page_kolaborasi_enabled: boolean;
}

const NAV_LINKS: ReadonlyArray<{
  label: string;
  href: string;
  visibilityKey: NavVisibilityKey;
}> = [
  { label: "Komunitas", href: "/tentang", visibilityKey: "page_tentang_enabled" },
  { label: "Acara", href: "/acara", visibilityKey: "page_acara_enabled" },
  { label: "Performer", href: "/talent", visibilityKey: "page_talent_enabled" },
  { label: "Kerja Sama", href: "/kolaborasi", visibilityKey: "page_kolaborasi_enabled" },
];

interface HeaderProps {
  pageVisibility?: HeaderPageVisibility;
}

export default function Header({ pageVisibility }: HeaderProps = {}) {
  const pathname = usePathname();
  const isHome = pathname === "/";

  const visibleNavLinks = NAV_LINKS.filter((link) =>
    pageVisibility ? pageVisibility[link.visibilityKey] !== false : true
  );

  const [isSignedIn, setIsSignedIn] = useState(false);
  const [isVisible, setIsVisible] = useState(!isHome);
  const [isHeaderFocused, setIsHeaderFocused] = useState(false);
  const [openMenuPathname, setOpenMenuPathname] = useState<string | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const firstMenuLinkRef = useRef<HTMLAnchorElement | null>(null);

  const isMobileMenuOpen = openMenuPathname === pathname;

  const closeMobileMenu = useCallback((restoreFocus = false) => {
    setOpenMenuPathname(null);
    if (restoreFocus) {
      window.requestAnimationFrame(() => {
        menuButtonRef.current?.focus();
      });
    }
  }, []);

  const toggleMobileMenu = () => {
    if (isMobileMenuOpen) {
      closeMobileMenu(true);
    } else {
      setOpenMenuPathname(pathname);
    }
  };

  useEffect(() => {
    const computeVisibility = () => {
      if (!isHome) {
        setIsVisible(true);
        return;
      }
      const heroEl = document.getElementById("hero-section");
      const threshold = heroEl ? heroEl.offsetHeight * 0.5 : 300;
      setIsVisible(window.scrollY > threshold);
    };

    const rafId = window.requestAnimationFrame(computeVisibility);
    window.addEventListener("scroll", computeVisibility, { passive: true });
    window.addEventListener("resize", computeVisibility, { passive: true });

    let active = true;
    let unsubscribe: (() => void) | undefined;
    async function connectSession() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        if (!active) return;
        const {
          data: { subscription },
        } = createClient().auth.onAuthStateChange(
          (_event: AuthChangeEvent, session: Session | null) => {
            setIsSignedIn(Boolean(session?.user));
          }
        );
        unsubscribe = () => subscription.unsubscribe();
      } catch (error) {
        console.error("Gagal memuat sesi:", error);
      }
    }

    if (document.readyState === "complete") {
      void connectSession();
    } else {
      window.addEventListener("load", connectSession, { once: true });
    }

    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", computeVisibility);
      window.removeEventListener("resize", computeVisibility);
      window.removeEventListener("load", connectSession);
      unsubscribe?.();
    };
  }, [isHome, pathname]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const desktop = window.matchMedia("(min-width: 1025px)");
    const onResize = () => {
      if (desktop.matches) closeMobileMenu(false);
    };
    desktop.addEventListener("change", onResize);
    const focusTimer = window.setTimeout(() => {
      firstMenuLinkRef.current?.focus({ preventScroll: true });
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 80);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        const links = document.querySelectorAll<HTMLAnchorElement>("#mobile-navigation-drawer a[href]");
        const last = links.item(links.length - 1);
        if (e.shiftKey && document.activeElement === menuButtonRef.current) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          menuButtonRef.current?.focus();
        }
      }
      if (e.key === "Escape") {
        e.preventDefault();
        closeMobileMenu(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      desktop.removeEventListener("change", onResize);
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileMenuOpen, closeMobileMenu]);

  const headerShown = isVisible || isMobileMenuOpen || isHeaderFocused;

  return (
    <>
      <header
        onFocusCapture={() => setIsHeaderFocused(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsHeaderFocused(false);
          }
        }}
        className={`fixed top-0 left-0 right-0 z-50 border-b border-[var(--pk-border)] bg-white/92 dark:bg-[#0B0B0C]/92 backdrop-blur-md transition-[transform,opacity,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          headerShown
            ? "translate-y-0 opacity-100 pointer-events-auto"
            : "-translate-y-full opacity-0 pointer-events-none"
        }`}
      >
        <div className="max-w-[var(--pk-max-width)] mx-auto px-[var(--pk-gutter)] h-[72px] grid grid-cols-[auto_1fr] min-[1025px]:grid-cols-[auto_1fr_auto] items-center gap-5">
          {/* Logo kiri */}
          <Link
            href="/"
            className="inline-flex items-center shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E8C025]"
            onClick={() => closeMobileMenu(false)}
          >
            <Image
              unoptimized
              src="/assets/panggung-kreator-logo-dark.webp"
              alt="Panggung Kreator"
              width={180}
              height={72}
              className="hidden dark:block h-[54px] sm:h-[60px] w-auto scale-[1.55] sm:scale-[1.6] origin-left object-contain"
            />
            <Image
              unoptimized
              src="/assets/panggung-kreator-logo-light.webp"
              alt="Panggung Kreator"
              width={180}
              height={72}
              className="block dark:hidden h-[54px] sm:h-[60px] w-auto scale-[1.55] sm:scale-[1.6] origin-left object-contain"
            />
          </Link>

          {/* Tautan utama tengah (Desktop) */}
          <nav
            aria-label="Navigasi utama"
            className="hidden min-[1025px]:flex items-center justify-self-center gap-1"
          >
            {visibleNavLinks.map((link) => {
              const isActive =
                pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative px-3.5 py-2 text-sm font-semibold rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8C025] ${
                    isActive
                      ? "text-[var(--pk-ink)] after:content-[''] after:absolute after:left-3.5 after:right-3.5 after:bottom-0.5 after:h-[2px] after:rounded-full after:bg-[#E8C025]"
                      : "text-[var(--pk-ink-2)] hover:text-[var(--pk-ink)] hover:bg-[var(--pk-surface)]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Akses akun kanan (Desktop) */}
          <div className="hidden min-[1025px]:flex items-center justify-self-end gap-2.5 shrink-0">
            {isSignedIn ? (
              <Link
                href="/myprofile"
                className="inline-flex items-center justify-center min-h-[40px] px-4 text-[13.5px] font-semibold rounded-full border border-[var(--pk-border)] text-[var(--pk-ink)] hover:border-[var(--pk-border-strong)] hover:bg-[var(--pk-surface)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8C025]"
              >
                Profil saya
              </Link>
            ) : (
              <Link
                href="/login"
                prefetch={false}
                className="inline-flex items-center justify-center min-h-[40px] px-4 text-[13.5px] font-semibold rounded-full border border-[var(--pk-border)] text-[var(--pk-ink)] hover:border-[var(--pk-border-strong)] hover:bg-[var(--pk-surface)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8C025]"
              >
                Masuk
              </Link>
            )}

            <Link
              href="/registration"
              className="group inline-flex items-center gap-3 min-h-[40px] pl-4 pr-1.5 py-1 rounded-full bg-[var(--pk-ink)] text-[var(--pk-canvas)] text-[13.5px] font-semibold hover:opacity-92 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8C025]"
            >
              <span>Gabung</span>
              <span
                aria-hidden="true"
                className="size-7 rounded-full bg-[var(--pk-canvas)] text-[var(--pk-ink)] inline-flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5"
              >
                <ArrowRight size={13} strokeWidth={2.4} />
              </span>
            </Link>
          </div>

          {/* Mobile: tombol Theme Mode + Menu */}
          <div className="flex items-center justify-self-end gap-2 min-[1025px]:hidden">
            <ThemeFab variant="inline" />
            <button
              ref={menuButtonRef}
              type="button"
              aria-label={isMobileMenuOpen ? "Tutup menu" : "Buka menu"}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
              onClick={toggleMobileMenu}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-full border border-[var(--pk-border-strong)] bg-[var(--pk-canvas)] text-[var(--pk-ink)] text-[13px] font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8C025]"
            >
              {isMobileMenuOpen ? (
                <>
                  <X size={15} aria-hidden="true" />
                  <span>Tutup</span>
                </>
              ) : (
                <>
                  <Menu size={15} aria-hidden="true" />
                  <span>Menu</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Menu Seluler dengan transisi buka/tutup halus */}
      <div
        id="mobile-navigation-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Menu navigasi"
        aria-hidden={!isMobileMenuOpen}
        className={`fixed inset-0 z-40 bg-[var(--pk-canvas)] min-[1025px]:hidden flex flex-col justify-between pt-24 pb-8 px-[var(--pk-gutter)] overflow-y-auto transition-[opacity,transform,visibility] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isMobileMenuOpen
            ? "opacity-100 translate-y-0 visible pointer-events-auto"
            : "opacity-0 -translate-y-4 invisible pointer-events-none"
        }`}
      >
        <nav
          aria-label="Navigasi seluler"
          className="flex flex-col border-t border-[var(--pk-border)]"
        >
          {visibleNavLinks.map((link, idx) => {
            const isActive =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                ref={idx === 0 ? firstMenuLinkRef : undefined}
                href={link.href}
                tabIndex={isMobileMenuOpen ? 0 : -1}
                onClick={() => closeMobileMenu(false)}
                aria-current={isActive ? "page" : undefined}
                style={{
                  transitionDelay: isMobileMenuOpen ? `${60 + idx * 40}ms` : "0ms",
                }}
                className={`flex items-center justify-between min-h-[54px] py-3.5 border-b border-[var(--pk-border)] font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight transition-[opacity,transform,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isMobileMenuOpen
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-2"
                } ${
                  isActive
                    ? "text-[var(--pk-ink)] underline decoration-[#E8C025] decoration-2 underline-offset-8"
                    : "text-[var(--pk-ink)] hover:text-[var(--pk-ink-2)]"
                }`}
              >
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div
          style={{
            transitionDelay: isMobileMenuOpen ? "240ms" : "0ms",
          }}
          className={`pt-8 space-y-3 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isMobileMenuOpen
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-3"
          }`}
        >
          <Link
            href="/registration"
            tabIndex={isMobileMenuOpen ? 0 : -1}
            onClick={() => closeMobileMenu(false)}
            className="flex items-center justify-center w-full min-h-[46px] px-5 py-3 text-sm font-bold rounded-full bg-[var(--pk-ink)] text-[var(--pk-canvas)]"
          >
            Gabung Membership
          </Link>
          {isSignedIn ? (
            <Link
              href="/myprofile"
              tabIndex={isMobileMenuOpen ? 0 : -1}
              onClick={() => closeMobileMenu(false)}
              className="flex items-center justify-center w-full min-h-[46px] px-5 py-3 text-sm font-semibold rounded-full border border-[var(--pk-border-strong)] text-[var(--pk-ink)]"
            >
              Profil saya
            </Link>
          ) : (
            <Link
              href="/login"
              prefetch={false}
              tabIndex={isMobileMenuOpen ? 0 : -1}
              onClick={() => closeMobileMenu(false)}
              className="flex items-center justify-center w-full min-h-[46px] px-5 py-3 text-sm font-semibold rounded-full border border-[var(--pk-border-strong)] text-[var(--pk-ink)]"
            >
              Masuk
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
