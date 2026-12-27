"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { HomeLoading } from "@/app/(community)/HomeLoading";

const MIN_VISIBLE_MS = 780;
const FADE_OUT_MS = 320;
const SAFETY_TIMEOUT_MS = 5000;

export default function PageTransitionLoader() {
  const pathname = usePathname();
  const [navId, setNavId] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

  const startedAtRef = useRef<number>(0);
  const isNavigatingRef = useRef(false);
  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unmountTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isHostAdmin =
    typeof window !== "undefined" &&
    (window.location.hostname.startsWith("admin.") ||
      window.location.hostname.includes("admin."));

  const isAdminRoute = Boolean(pathname?.startsWith("/admin") || isHostAdmin);

  const clearTimers = () => {
    if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    if (unmountTimerRef.current) clearTimeout(unmountTimerRef.current);
    if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
  };

  const finishTransition = () => {
    if (!isNavigatingRef.current) return;
    isNavigatingRef.current = false;

    if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);

    const elapsed = Date.now() - startedAtRef.current;
    const remaining = Math.max(0, MIN_VISIBLE_MS - elapsed);

    if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    dismissTimerRef.current = setTimeout(() => {
      setVisible(false);
      if (unmountTimerRef.current) clearTimeout(unmountTimerRef.current);
      unmountTimerRef.current = setTimeout(() => {
        setMounted(false);
      }, FADE_OUT_MS);
    }, remaining);
  };

  // Dismiss overlay once the new pathname has committed
  useEffect(() => {
    if (isAdminRoute) return;
    if (isNavigatingRef.current) {
      finishTransition();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, isAdminRoute]);

  // Intercept internal link clicks to trigger the logo loader immediately on navigation
  useEffect(() => {
    if (isAdminRoute) return;

    function handleLinkClick(e: MouseEvent) {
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

      const target = (e.target as HTMLElement).closest("a") as HTMLAnchorElement | null;
      if (!target) return;

      const href = target.getAttribute("href");
      if (!href) return;

      const isInternal =
        href.startsWith("/") &&
        !href.startsWith("//") &&
        !href.startsWith("#") &&
        !href.includes("#") &&
        !target.getAttribute("target") &&
        !target.getAttribute("download");

      if (!isInternal) return;
      if (href.startsWith("/admin")) return;

      const nextPath = href.split("?")[0].split("#")[0];
      const currentPath = window.location.pathname;
      if (nextPath === currentPath) return;

      clearTimers();
      isNavigatingRef.current = true;
      startedAtRef.current = Date.now();
      setVisible(false);
      setNavId((id) => id + 1);
      setMounted(true);
      window.requestAnimationFrame(() => {
        setVisible(true);
      });

      // Safety dismiss in case navigation is aborted or errors out
      safetyTimerRef.current = setTimeout(() => {
        finishTransition();
      }, SAFETY_TIMEOUT_MS);
    }

    document.addEventListener("click", handleLinkClick, { capture: true });
    return () => {
      document.removeEventListener("click", handleLinkClick, { capture: true });
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdminRoute]);

  if (isAdminRoute || !mounted) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[9998] transition-opacity ease-out"
      style={{
        opacity: visible ? 1 : 0,
        transitionDuration: visible ? "180ms" : `${FADE_OUT_MS}ms`,
        pointerEvents: visible ? "auto" : "none",
      }}
    >
      <HomeLoading key={navId} />
    </div>
  );
}
