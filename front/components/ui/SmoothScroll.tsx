"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import type Lenis from "lenis";

const HEADER_OFFSET = 64;

function isSimpleHashSelector(hash: string): boolean {
  return /^#[a-zA-Z][a-zA-Z0-9_-]*$/.test(hash);
}

function scrollToTarget(
  target: number | HTMLElement,
  lenis: Lenis | null,
  prefersReduced: boolean
) {
  const offset = typeof target === "number"
    ? 0
    : Number.parseFloat(getComputedStyle(target).getPropertyValue("--anchor-scroll-offset")) || HEADER_OFFSET;
  const top =
    typeof target === "number"
      ? target
      : Math.max(
          0,
          target.getBoundingClientRect().top + window.scrollY - offset
        );

  if (lenis && !prefersReduced) {
    lenis.scrollTo(top, { duration: typeof target === "number" ? 1.15 : 1.05 });
    return;
  }

  window.scrollTo({
    top,
    behavior: prefersReduced ? "auto" : "smooth",
  });
}

/**
 * SmoothScroll menggunakan Lenis yang disinkronkan dengan GSAP ScrollTrigger
 * pada halaman publik termasuk beranda, serta menangani animasi scroll
 * untuk anchor section (#...) dan tombol kembali ke atas (#).
 */
export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    const hasHash = Boolean(window.location.hash && isSimpleHashSelector(window.location.hash));
    if (!hasHash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isAdminRoute = pathname?.startsWith("/admin");
    const isFinePointer = window.matchMedia("(pointer: fine)").matches;

    let lenisInstance: Lenis | null = null;
    let destroyLenis: (() => void) | undefined;
    let active = true;

    async function initLenis() {
      if (reduced.matches || isAdminRoute || !isFinePointer) return;
      try {
        const [{ default: LenisCtor }, gsapModule, scrollTriggerModule] =
          await Promise.all([
            import("lenis"),
            import("gsap"),
            import("gsap/ScrollTrigger"),
          ]);
        if (!active || reduced.matches || lenisInstance) return;

        const gsap = gsapModule.default;
        const ScrollTrigger = scrollTriggerModule.ScrollTrigger;
        gsap.registerPlugin(ScrollTrigger);

        const lenis = new LenisCtor({
          // The fixed-height root does not resize when streamed page content grows.
          content: document.body,
          duration: 1.0,
          easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          wheelMultiplier: 0.95,
        });

        lenisInstance = lenis;
        if (!hasHash) {
          lenis.scrollTo(0, { immediate: true });
        }
        lenis.on("scroll", ScrollTrigger.update);

        const tick = (time: number) => {
          lenis.raf(time * 1000);
        };
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);

        destroyLenis = () => {
          lenisInstance = null;
          gsap.ticker.remove(tick);
          lenis.destroy();
        };
      } catch {
        // Fallback aman ke native browser scroll
      }
    }

    function syncMotion() {
      if (reduced.matches) {
        destroyLenis?.();
        destroyLenis = undefined;
      } else {
        void initLenis();
      }
    }
    if (isAdminRoute) return;
    syncMotion();
    reduced.addEventListener("change", syncMotion);

    function handleAnchorClick(e: MouseEvent) {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const target = (e.target as HTMLElement).closest(
        "a[href^='#']"
      ) as HTMLAnchorElement | null;
      if (!target) return;

      const hash = target.getAttribute("href");
      if (!hash) return;

      if (hash === "#" || hash === "#top") {
        e.preventDefault();
        scrollToTarget(0, lenisInstance, reduced.matches);
        if (window.location.hash) {
          window.history.pushState(null, "", window.location.pathname + window.location.search);
        }
        return;
      }

      if (isSimpleHashSelector(hash)) {
        const el = document.querySelector<HTMLElement>(hash);
        if (el) {
          e.preventDefault();
          scrollToTarget(el, lenisInstance, reduced.matches);
          window.history.pushState(null, "", hash);
        }
      }
    }

    document.addEventListener("click", handleAnchorClick);

    let timer: ReturnType<typeof setTimeout> | undefined;
    if (window.location.hash && isSimpleHashSelector(window.location.hash)) {
      timer = setTimeout(() => {
        const el = document.querySelector<HTMLElement>(window.location.hash);
        if (el) {
          scrollToTarget(el, lenisInstance, reduced.matches);
        }
      }, 200);
    }

    return () => {
      active = false;
      reduced.removeEventListener("change", syncMotion);
      destroyLenis?.();
      document.removeEventListener("click", handleAnchorClick);
      if (timer) clearTimeout(timer);
    };
  }, [pathname]);

  return <>{children}</>;
}
