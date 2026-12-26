"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./home.module.css";

export interface HeroFeaturedEvent {
  slug: string;
  title: string;
  scheduleLabel: string;
}

interface HeroPhotoDeckProps {
  featuredEvent: HeroFeaturedEvent | null;
}

interface HeroCardItem {
  id: "content" | "networking" | "speaking";
  desktopClass: string;
  imageSrc: string;
  imageAlt: string;
  sizes: string;
  title: string;
  subtitle: string;
  hasLiveDock?: boolean;
}

const HERO_CARDS: readonly HeroCardItem[] = [
  {
    id: "content",
    desktopClass: styles.hcFigLeft,
    imageSrc: "/assets/landing-page/content-creator.JPG",
    imageAlt: "Praktik berbicara di depan kamera ponsel untuk Content Creation",
    sizes: "(max-width: 720px) 88vw, 28vw",
    title: "Content Creation",
    subtitle: "Kamera & narasi",
  },
  {
    id: "networking",
    desktopClass: styles.hcFigMid,
    imageSrc: "/assets/landing-page/networking.jpg",
    imageAlt: "Pertemuan hangat anggota komunitas Panggung Kreator Bandung",
    sizes: "(max-width: 720px) 88vw, 44vw",
    title: "Komunitas & Networking",
    subtitle: "Bandung, rutin mingguan",
    hasLiveDock: true,
  },
  {
    id: "speaking",
    desktopClass: styles.hcFigRight,
    imageSrc: "/assets/landing-page/public-speaking.jpg",
    imageAlt: "Anggota melatih presentasi public speaking bersama rekan",
    sizes: "(max-width: 720px) 88vw, 28vw",
    title: "Public Speaking",
    subtitle: "Presentasi & MC",
  },
];

// Mobile stack order: Komunitas & Networking first, then Content Creation, then Public Speaking.
const MOBILE_STACK_ORDER = [1, 0, 2] as const;
const CARD_COUNT = MOBILE_STACK_ORDER.length;
const SWIPE_DISTANCE_PX = 52;
const SWIPE_VELOCITY_PX_MS = 0.35;
const EXIT_DURATION_MS = 230;
const AUTO_SLIDE_INTERVAL_MS = 3600;

export function HeroPhotoDeck({ featuredEvent }: HeroPhotoDeckProps) {
  const [activeStep, setActiveStep] = useState(0);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [exiting, setExiting] = useState<{
    cardIdx: number;
    dir: "left" | "right";
  } | null>(null);

  const stripRef = useRef<HTMLDivElement | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const didDragRef = useRef(false);
  const gestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    locked: "horizontal" | "vertical" | null;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  const isMobileViewport = () =>
    typeof window !== "undefined" && window.innerWidth <= 720;

  const advanceDeck = useCallback(
    (delta: 1 | -1, exitDir: "left" | "right") => {
      const currentFrontIdx = MOBILE_STACK_ORDER[activeStep];
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
      setExiting({ cardIdx: currentFrontIdx, dir: exitDir });
      setActiveStep((prev) => (prev + delta + CARD_COUNT) % CARD_COUNT);
      exitTimerRef.current = window.setTimeout(() => {
        setExiting(null);
        exitTimerRef.current = null;
      }, EXIT_DURATION_MS);
    },
    [activeStep]
  );

  useEffect(() => {
    if (isDragging) return;
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      if (document.hidden || window.innerWidth > 720) return;
      advanceDeck(1, "left");
    }, AUTO_SLIDE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [activeStep, isDragging, advanceDeck]);

  const jumpToStep = useCallback(
    (targetStep: number) => {
      if (targetStep === activeStep) return;
      const forwardDist = (targetStep - activeStep + CARD_COUNT) % CARD_COUNT;
      const exitDir: "left" | "right" = forwardDist === 1 ? "left" : "right";
      const currentFrontIdx = MOBILE_STACK_ORDER[activeStep];
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
      setExiting({ cardIdx: currentFrontIdx, dir: exitDir });
      setActiveStep(targetStep);
      exitTimerRef.current = window.setTimeout(() => {
        setExiting(null);
        exitTimerRef.current = null;
      }, EXIT_DURATION_MS);
    },
    [activeStep]
  );

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!isMobileViewport()) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    didDragRef.current = false;
    gestureRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      locked: null,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== e.pointerId) return;

    const dx = e.clientX - gesture.startX;
    const dy = e.clientY - gesture.startY;

    if (gesture.locked === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.15) {
        gesture.locked = "horizontal";
        didDragRef.current = true;
        setIsDragging(true);
        stripRef.current?.setPointerCapture?.(e.pointerId);
      } else {
        gesture.locked = "vertical";
        return;
      }
    }

    if (gesture.locked === "horizontal") {
      setDragOffset({
        x: dx,
        y: Math.max(-14, Math.min(14, dy * 0.18)),
      });
    }
  };

  const finishGesture = (e: PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== e.pointerId) return;

    const dx = e.clientX - gesture.startX;
    const elapsed = Math.max(1, performance.now() - gesture.startTime);
    const velocity = Math.abs(dx) / elapsed;
    const wasHorizontal = gesture.locked === "horizontal";

    if (stripRef.current?.hasPointerCapture?.(e.pointerId)) {
      stripRef.current.releasePointerCapture(e.pointerId);
    }

    gestureRef.current = null;
    setIsDragging(false);
    setDragOffset({ x: 0, y: 0 });

    if (
      wasHorizontal &&
      (Math.abs(dx) >= SWIPE_DISTANCE_PX ||
        (Math.abs(dx) >= 24 && velocity >= SWIPE_VELOCITY_PX_MS))
    ) {
      if (dx < 0) {
        advanceDeck(1, "left");
      } else {
        advanceDeck(-1, "right");
      }
    }
  };

  const progress = Math.min(Math.abs(dragOffset.x) / 140, 1);
  const rotation = Math.max(-6, Math.min(6, dragOffset.x * 0.03));

  const deckVars = {
    "--deck-drag-x": `${dragOffset.x}px`,
    "--deck-drag-y": `${dragOffset.y}px`,
    "--deck-drag-rot": `${rotation}deg`,
    "--deck-progress": progress.toFixed(3),
  } as CSSProperties;

  return (
    <>
      <div
        ref={stripRef}
        className={styles.hcStrip}
        style={deckVars}
        data-dragging={isDragging ? "true" : "false"}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishGesture}
        onPointerCancel={finishGesture}
        onClickCapture={(e) => {
          if (didDragRef.current) {
            e.preventDefault();
            e.stopPropagation();
            didDragRef.current = false;
          }
        }}
      >
        {HERO_CARDS.map((card, cardIdx) => {
          const stackIdx = MOBILE_STACK_ORDER.indexOf(
            cardIdx as (typeof MOBILE_STACK_ORDER)[number]
          );
          const stackPos = (stackIdx - activeStep + CARD_COUNT) % CARD_COUNT;
          const isExiting = exiting?.cardIdx === cardIdx;

          return (
            <figure
              key={card.id}
              className={`${styles.hcFig} ${card.desktopClass}`}
              data-stack-pos={stackPos}
              data-exiting={isExiting ? exiting.dir : undefined}
              onClick={() => {
                if (isMobileViewport() && stackPos !== 0 && !didDragRef.current) {
                  jumpToStep(stackIdx);
                }
              }}
            >
              <div className={styles.hcPhotoFrame}>
                <Image
                  src={card.imageSrc}
                  alt={card.imageAlt}
                  fill
                  priority
                  draggable={false}
                  sizes={card.sizes}
                />

                {card.hasLiveDock && featuredEvent && (
                  <Link
                    href={`/acara/${featuredEvent.slug}`}
                    className={styles.hcLiveDock}
                    aria-label={`Lihat detail ${featuredEvent.title}`}
                  >
                    <div className={styles.hldText}>
                      <div className={styles.hldSub}>
                        <span className={styles.hldDot} />
                        <span>{featuredEvent.scheduleLabel}</span>
                        <span className={styles.hldEq} aria-hidden="true">
                          <i />
                          <i />
                          <i />
                          <i />
                        </span>
                      </div>
                      <div className={styles.hldTitle}>
                        {featuredEvent.title}
                      </div>
                    </div>
                    <span className={styles.hldPill}>Detail</span>
                  </Link>
                )}
              </div>
              <figcaption>
                <strong>{card.title}</strong>
                <span>{card.subtitle}</span>
              </figcaption>
            </figure>
          );
        })}
      </div>

      <div className={styles.hcDeckControls} aria-label="Navigasi kartu hero">
        <div className={styles.hcDeckDots} role="tablist">
          {MOBILE_STACK_ORDER.map((cardIdx, stepIdx) => {
            const card = HERO_CARDS[cardIdx];
            const isActive = stepIdx === activeStep;
            return (
              <button
                key={card.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Tampilkan kartu ${card.title}`}
                className={`${styles.hcDeckDot} ${isActive ? styles.hcDeckDotActive : ""}`}
                onClick={() => jumpToStep(stepIdx)}
              />
            );
          })}
        </div>

        <div className={styles.hcDeckActions}>
          <span className={`${styles.hcDeckCount} ${styles.tnum}`}>
            Geser · {activeStep + 1}/{CARD_COUNT}
          </span>
          <div className={styles.hcDeckArrows}>
            <button
              type="button"
              className={styles.hcDeckArrowBtn}
              aria-label="Kartu sebelumnya"
              onClick={() => advanceDeck(-1, "right")}
            >
              <ChevronLeft size={15} strokeWidth={2.2} />
            </button>
            <button
              type="button"
              className={styles.hcDeckArrowBtn}
              aria-label="Kartu berikutnya"
              onClick={() => advanceDeck(1, "left")}
            >
              <ChevronRight size={15} strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
