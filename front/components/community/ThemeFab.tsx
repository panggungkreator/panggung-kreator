"use client";

import React, { useEffect, useRef, useState } from "react";
import { Moon, Sun } from "lucide-react";

type DocumentWithViewTransition = Document & {
  startViewTransition?: (updateCallback: () => void) => {
    ready: Promise<void>;
  };
};

export function ThemeFab({
  variant = "fab",
}: {
  variant?: "fab" | "inline";
} = {}) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const applyTheme = (nextTheme: "light" | "dark") => {
    setTheme(nextTheme);
    try {
      localStorage.setItem("theme", nextTheme);
    } catch {
      // Ignore storage failures in restricted contexts.
    }
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
  };

  const handleToggle = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const doc = document as DocumentWithViewTransition;
    const rect = buttonRef.current?.getBoundingClientRect();

    if (!prefersReduced && rect && typeof doc.startViewTransition === "function") {
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const transition = doc.startViewTransition(() => applyTheme(nextTheme));
      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 540,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            }
          );
        })
        .catch(() => {
          // Graceful fallback if animation is interrupted.
        });
      return;
    }

    applyTheme(nextTheme);
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={handleToggle}
      aria-label={
        theme === "dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap"
      }
      title={theme === "dark" ? "Mode Terang" : "Mode Gelap"}
      className={
        variant === "inline"
          ? "size-[42px] rounded-full border border-[var(--pk-border)] bg-[var(--pk-canvas)] text-[var(--pk-ink)] hover:border-[var(--pk-border-strong)] hover:bg-[var(--pk-surface)] inline-flex items-center justify-center cursor-pointer transition-[transform,background-color,color,border-color] duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8C025]"
          : "hidden min-[1025px]:inline-flex fixed right-[22px] bottom-[22px] z-[80] size-[50px] rounded-full border border-[var(--pk-border-strong)] bg-[var(--pk-ink)] text-[var(--pk-canvas)] dark:bg-[#E8C025] dark:text-[#0E0E10] dark:border-[#E8C025] items-center justify-center shadow-[0_14px_32px_rgba(14,14,16,0.22)] dark:shadow-[0_14px_32px_rgba(0,0,0,0.45)] cursor-pointer transition-[transform,background-color,color,border-color] duration-200 hover:-translate-y-0.5 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#E8C025]"
      }
    >
      <span className="relative size-5 inline-flex items-center justify-center" aria-hidden="true">
        <Moon
          size={19}
          strokeWidth={2.1}
          className="absolute transition-[transform,opacity] duration-300 opacity-100 rotate-0 scale-100 dark:opacity-0 dark:rotate-90 dark:scale-50"
        />
        <Sun
          size={19}
          strokeWidth={2.1}
          className="absolute transition-[transform,opacity] duration-300 opacity-0 -rotate-90 scale-50 dark:opacity-100 dark:rotate-0 dark:scale-100"
        />
      </span>
    </button>
  );
}
