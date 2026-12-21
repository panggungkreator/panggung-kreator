"use client";

import React, { useEffect } from "react";

const HEADER_OFFSET = 90;

function isSimpleHashSelector(hash: string): boolean {
  return /^#[a-zA-Z][a-zA-Z0-9_-]*$/.test(hash);
}

function scrollToHash(hash: string, behavior: ScrollBehavior) {
  if (!isSimpleHashSelector(hash)) return false;
  const el = document.querySelector(hash);
  if (!el) return false;

  const top = el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({
    top: Math.max(0, top),
    behavior: prefersReduced ? "auto" : behavior,
  });
  return true;
}

export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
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

      const target = (e.target as HTMLElement).closest("a[href^='#']") as HTMLAnchorElement | null;
      if (!target) return;

      const hash = target.getAttribute("href");
      if (!hash || hash === "#") return;

      if (scrollToHash(hash, "smooth")) {
        e.preventDefault();
        window.history.pushState(null, "", hash);
      }
    }

    document.addEventListener("click", handleAnchorClick);

    let timer: ReturnType<typeof setTimeout> | undefined;
    if (window.location.hash && isSimpleHashSelector(window.location.hash)) {
      timer = setTimeout(() => {
        scrollToHash(window.location.hash, "smooth");
      }, 200);
    }

    return () => {
      document.removeEventListener("click", handleAnchorClick);
      if (timer) clearTimeout(timer);
    };
  }, []);

  return <>{children}</>;
}
