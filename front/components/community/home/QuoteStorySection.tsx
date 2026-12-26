"use client";

import React, { useEffect, useRef, useState } from "react";
import styles from "./home.module.css";

interface QuoteToken {
  text: string;
  highlight?: boolean;
}

const QUOTE_TOKENS: QuoteToken[] = [
  { text: "“Setiap" },
  { text: "panggung" },
  { text: "yang" },
  { text: "kita" },
  { text: "pijak," },
  { text: "sekecil" },
  { text: "apa" },
  { text: "pun," },
  { text: "adalah" },
  { text: "satu langkah nyata", highlight: true },
  { text: "menuju" },
  { text: "versi" },
  { text: "terbaik" },
  { text: "diri" },
  { text: "sendiri.”" },
];

export function QuoteStorySection() {
  const runwayRef = useRef<HTMLElement | null>(null);
  const [litCount, setLitCount] = useState(0);
  const [underlineOffset, setUnderlineOffset] = useState(380);
  const [waveOffset, setWaveOffset] = useState(320);
  const [showSignoff, setShowSignoff] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let ticking = false;

    const updateFromScroll = () => {
      ticking = false;
      if (prefersReduced) {
        setLitCount(QUOTE_TOKENS.length);
        setUnderlineOffset(0);
        setWaveOffset(0);
        setShowSignoff(true);
        return;
      }

      const el = runwayRef.current;
      if (!el) return;
      const vh = window.innerHeight;
      const rect = el.getBoundingClientRect();
      const travel = el.offsetHeight - vh;
      if (travel <= 0) return;

      const prog = Math.min(
        1,
        Math.max(0, (-rect.top + vh * 0.25) / (travel + vh * 0.25))
      );

      const wordProg = Math.min(1, prog / 0.7);
      const nextLit = Math.min(
        QUOTE_TOKENS.length,
        Math.floor(wordProg * QUOTE_TOKENS.length)
      );
      const allLit = nextLit >= QUOTE_TOKENS.length;
      setLitCount(nextLit);

      const uProg = Math.min(1, Math.max(0, (prog - 0.36) / 0.26));
      setUnderlineOffset(Math.round(380 * (1 - uProg)));

      const wProg = allLit ? Math.min(1, Math.max(0, (prog - 0.72) / 0.14)) : 0;
      setWaveOffset(Math.round(320 * (1 - wProg)));

      setShowSignoff(allLit && prog >= 0.84);
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateFromScroll);
      }
    };

    const initRaf = window.requestAnimationFrame(updateFromScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    const allWordsLit = litCount >= QUOTE_TOKENS.length;
  const effectiveWaveOffset = allWordsLit ? waveOffset : 320;
  const isSignoffVisible = allWordsLit && showSignoff;

  return () => {
      window.cancelAnimationFrame(initRaf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const allWordsLit = litCount >= QUOTE_TOKENS.length;
  const effectiveWaveOffset = allWordsLit ? waveOffset : 320;
  const isSignoffVisible = allWordsLit && showSignoff;

  return (
    <section
      ref={runwayRef}
      id="quote-story"
      aria-label="Filosofi Panggung Kreator"
      className={styles.quoteRunway}
    >
      <div className={styles.quoteSticky}>
        <div className={styles.quoteInner}>
          <p className={styles.quoteStory}>
            {QUOTE_TOKENS.map((token, idx) => {
              const isLit = idx < litCount;
              const allWordsLit = litCount >= QUOTE_TOKENS.length;
  const effectiveWaveOffset = allWordsLit ? waveOffset : 320;
  const isSignoffVisible = allWordsLit && showSignoff;

  return (
                <span
                  key={`${token.text}-${idx}`}
                  className={`${styles.qWord} ${
                    isLit ? styles.qWordLit : ""
                  } ${token.highlight ? styles.qHighlight : ""}`}
                >
                  {token.text}
                  {token.highlight && (
                    <svg
                      className={styles.qUnderlineSvg}
                      viewBox="0 0 360 22"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M4 16 C 102 5, 254 5, 356 13"
                        stroke="#0E0E10"
                        strokeWidth="5.5"
                        strokeLinecap="round"
                        strokeDasharray="380"
                        strokeDashoffset={underlineOffset}
                      />
                    </svg>
                  )}
                </span>
              );
            })}
          </p>

          <div className={styles.quoteWaveWrap}>
            <svg
              width="260"
              height="28"
              viewBox="0 0 260 28"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4 16 C 34 3, 56 26, 86 14 C 116 2, 144 26, 174 14 C 204 2, 228 24, 256 12"
                stroke="#0E0E10"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeDasharray="320"
                strokeDashoffset={effectiveWaveOffset}
              />
            </svg>
            <div
              className={`${styles.quoteSignoff} ${
                isSignoffVisible ? styles.quoteSignoffShown : ""
              }`}
            >
              #ONESTAGEONEPROGRESS
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
