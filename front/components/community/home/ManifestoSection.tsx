"use client";

import React, { useEffect, useRef, useState } from "react";
import styles from "./home.module.css";

export function ManifestoSection() {
  const lineRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [litLines, setLitLines] = useState<[boolean, boolean, boolean]>([
    true,
    false,
    false,
  ]);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      const rafId = window.requestAnimationFrame(() => {
        setLitLines([true, true, true]);
      });
      return () => window.cancelAnimationFrame(rafId);
    }

    let ticking = false;
    const updateFocus = () => {
      ticking = false;
      const vh = window.innerHeight;
      const next: [boolean, boolean, boolean] = [true, false, false];
      lineRefs.current.forEach((el, idx) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        next[idx] = rect.top < vh * (0.86 - idx * 0.04);
      });
      setLitLines((prev) =>
        prev[0] === next[0] && prev[1] === next[1] && prev[2] === next[2]
          ? prev
          : next
      );
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateFocus);
      }
    };

    const initRaf = window.requestAnimationFrame(updateFocus);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(initRaf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section
      id="manifesto"
      aria-label="Pengenalan komunitas"
      className={styles.manifestoSec}
    >
      <div className={`${styles.wrap} ${styles.manifestoBox}`}>
        <div
          ref={(el) => {
            lineRefs.current[0] = el;
          }}
          className={`${styles.mfLine} ${litLines[0] ? styles.mfLineLit : ""}`}
        >
          Di sini kamu tidak cuma datang untuk{" "}
          <span
            className={styles.inlinePill}
            style={{ "--rot": "-2.2deg" } as React.CSSProperties}
          >
            Belajar Teori
          </span>
          ,
        </div>

        <div
          ref={(el) => {
            lineRefs.current[1] = el;
          }}
          className={`${styles.mfLine} ${litLines[1] ? styles.mfLineLit : ""}`}
        >
          tapi melatih{" "}
          <span
            className={styles.inlinePill}
            style={{ "--rot": "1.8deg" } as React.CSSProperties}
          >
            Public Speaking
          </span>
          ,{" "}
          <span
            className={styles.inlinePill}
            style={{ "--rot": "-1.5deg" } as React.CSSProperties}
          >
            Content Creation
          </span>
          , dan{" "}
          <span
            className={styles.inlinePill}
            style={{ "--rot": "2deg" } as React.CSSProperties}
          >
            Personal Branding
          </span>
        </div>

        <div
          ref={(el) => {
            lineRefs.current[2] = el;
          }}
          className={`${styles.mfLine} ${litLines[2] ? styles.mfLineLit : ""}`}
        >
          lewat{" "}
          <span
            className={`${styles.inlinePill} ${styles.inlinePillGold}`}
            style={{ "--rot": "-1.6deg" } as React.CSSProperties}
          >
            9 format praktik
          </span>{" "}
          yang aman bagi pemula hingga siap jadi performer.
        </div>
      </div>
    </section>
  );
}
