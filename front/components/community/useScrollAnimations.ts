"use client";

import { useEffect, useCallback, useRef } from "react";

const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
const EASE_TEXT = "cubic-bezier(0.16, 1, 0.3, 1)";

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

type ScrollTask = () => void;

// Shared lightweight rAF scroll scheduler so all parallax / lineReveal elements
// share a single passive scroll listener instead of attaching one per element.
const activeScrollTasks = new Set<ScrollTask>();
let scrollBound = false;
let rafId: number | null = null;

function flushScrollTasks() {
  rafId = null;
  activeScrollTasks.forEach((task) => task());
}

function scheduleScrollFlush() {
  if (rafId !== null) return;
  rafId = window.requestAnimationFrame(flushScrollTasks);
}

function addScrollTask(task: ScrollTask) {
  activeScrollTasks.add(task);
  if (!scrollBound && typeof window !== "undefined") {
    window.addEventListener("scroll", scheduleScrollFlush, { passive: true });
    window.addEventListener("resize", scheduleScrollFlush, { passive: true });
    scrollBound = true;
  }
  task();
}

function removeScrollTask(task: ScrollTask) {
  activeScrollTasks.delete(task);
  if (activeScrollTasks.size === 0 && scrollBound && typeof window !== "undefined") {
    window.removeEventListener("scroll", scheduleScrollFlush);
    window.removeEventListener("resize", scheduleScrollFlush);
    scrollBound = false;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }
}

export function useScrollAnimations() {
  const cleanupsRef = useRef<(() => void)[]>([]);

  useEffect(() => {
    const cleanups = cleanupsRef.current;
    return () => {
      cleanups.forEach((fn) => fn());
      cleanups.length = 0;
    };
  }, []);

  /**
   * Fade-up entrance: element glides upward from opacity 0 to 1.
   * Replays cleanly when scrolled back above the trigger point.
   */
  const fadeUp = useCallback(
    (element: HTMLElement | null, delay = 0, y = 40, duration = 0.85) => {
      if (!element || typeof window === "undefined") return;
      if (element.getAttribute("data-animated")) return;
      element.setAttribute("data-animated", "true");

      if (prefersReducedMotion()) {
        element.style.opacity = "1";
        element.style.transform = "none";
        cleanupsRef.current.push(() => {
          element.removeAttribute("data-animated");
          element.style.opacity = "";
          element.style.transform = "";
        });
        return;
      }

      const hide = () => {
        element.style.willChange = "transform, opacity";
        element.style.opacity = "0";
        element.style.transform = `translate3d(0, ${y}px, 0)`;
      };

      const show = () => {
        element.style.opacity = "1";
        element.style.transform = "translate3d(0, 0, 0)";
      };

      element.style.transition = `opacity ${duration}s ${EASE_OUT} ${delay}s, transform ${duration}s ${EASE_OUT} ${delay}s`;
      hide();

      const onTransitionEnd = (e: TransitionEvent) => {
        if (e.target === element && element.style.opacity === "1") {
          element.style.willChange = "";
        }
      };
      element.addEventListener("transitionend", onTransitionEnd);

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            show();
          } else if (entry.boundingClientRect.top > 0) {
            hide();
          }
        },
        { threshold: 0.01, rootMargin: "0px 0px -8% 0px" }
      );
      observer.observe(element);

      cleanupsRef.current.push(() => {
        observer.disconnect();
        element.removeEventListener("transitionend", onTransitionEnd);
        element.removeAttribute("data-animated");
        element.style.opacity = "";
        element.style.transform = "";
        element.style.transition = "";
        element.style.willChange = "";
      });
    },
    []
  );

  /**
   * Text reveal: splits text into individual characters that slide up
   * from behind a clipping mask using pure CSS transitions.
   */
  const textReveal = useCallback((element: HTMLElement | null, delay = 0) => {
    if (!element || typeof window === "undefined") return;
    if (element.getAttribute("data-animated")) return;
    element.setAttribute("data-animated", "true");

    if (prefersReducedMotion()) {
      element.style.opacity = "1";
      cleanupsRef.current.push(() => {
        element.removeAttribute("data-animated");
        element.style.opacity = "";
      });
      return;
    }

    const originalHTML = element.innerHTML;
    const childNodes = Array.from(element.childNodes);
    element.innerHTML = "";
    element.style.opacity = "1";

    const allCharSpans: HTMLSpanElement[] = [];

    const appendWords = (parent: HTMLElement, text: string) => {
      const words = text.split(/(\s+)/);
      words.forEach((word) => {
        if (word.trim() === "") {
          parent.appendChild(document.createTextNode(word));
          return;
        }
        const wordSpan = document.createElement("span");
        wordSpan.className =
          "inline-block whitespace-nowrap overflow-hidden py-[0.15em] -my-[0.15em]";

        for (const char of word) {
          const charSpan = document.createElement("span");
          charSpan.textContent = char;
          charSpan.className = "inline-block";
          charSpan.style.transform = "translate3d(0, 120%, 0)";
          wordSpan.appendChild(charSpan);
          allCharSpans.push(charSpan);
        }

        parent.appendChild(wordSpan);
      });
    };

    childNodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        appendWords(element, node.nodeValue || "");
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const htmlElement = node as HTMLElement;
        if (htmlElement.tagName === "BR") {
          element.appendChild(document.createElement("br"));
          return;
        }
        const containerSpan = document.createElement("span");
        containerSpan.className = htmlElement.className;
        appendWords(containerSpan, htmlElement.textContent || "");
        element.appendChild(containerSpan);
      }
    });

    allCharSpans.forEach((span, idx) => {
      span.style.transition = `transform 0.8s ${EASE_TEXT} ${delay + idx * 0.016}s`;
    });

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          allCharSpans.forEach((span) => {
            span.style.transform = "translate3d(0, 0, 0)";
          });
        } else if (entry.boundingClientRect.top > 0) {
          allCharSpans.forEach((span) => {
            span.style.transform = "translate3d(0, 120%, 0)";
          });
        }
      },
      { threshold: 0.01, rootMargin: "0px 0px -8% 0px" }
    );
    observer.observe(element);

    cleanupsRef.current.push(() => {
      observer.disconnect();
      element.innerHTML = originalHTML;
      element.removeAttribute("data-animated");
      element.style.opacity = "";
    });
  }, []);

  /**
   * Parallax: element shifts smoothly relative to viewport scroll position,
   * active only while its container is intersecting the viewport.
   */
  const parallax = useCallback((element: HTMLElement | null, speed = 0.15) => {
    if (!element || typeof window === "undefined") return;
    if (element.getAttribute("data-animated")) return;
    element.setAttribute("data-animated", "true");

    if (prefersReducedMotion()) {
      cleanupsRef.current.push(() => {
        element.removeAttribute("data-animated");
      });
      return;
    }

    const trigger = element.parentElement || element;
    const range = 12 * speed * 10; // matches previous GSAP yPercent range
    let inView = false;

    const update = () => {
      if (!inView) return;
      const rect = trigger.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const total = vh + rect.height;
      const progress = total > 0 ? (vh - rect.top) / total : 0.5;
      const clamped = Math.max(0, Math.min(1, progress));
      const yPercent = -range + clamped * (range * 2);
      element.style.transform = `translate3d(0, ${yPercent.toFixed(2)}%, 0)`;
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) {
          element.style.willChange = "transform";
          addScrollTask(update);
        } else {
          removeScrollTask(update);
          element.style.willChange = "";
        }
      },
      { rootMargin: "100px 0px 100px 0px" }
    );
    observer.observe(trigger);

    cleanupsRef.current.push(() => {
      observer.disconnect();
      removeScrollTask(update);
      element.removeAttribute("data-animated");
      element.style.transform = "";
      element.style.willChange = "";
    });
  }, []);

  /**
   * Counter-up: numeric value animates smoothly from 0 to target via rAF.
   * Preserves initial SSR text until scrolled into view.
   */
  const counterUp = useCallback(
    (
      element: HTMLElement | null,
      targetValue: number,
      suffix = "",
      duration = 1.6
    ) => {
      if (!element || typeof window === "undefined") return;
      if (element.getAttribute("data-animated")) return;
      element.setAttribute("data-animated", "true");

      if (prefersReducedMotion()) {
        element.textContent = targetValue.toLocaleString() + suffix;
        cleanupsRef.current.push(() => {
          element.removeAttribute("data-animated");
        });
        return;
      }

      let animFrameId: number | null = null;
      let hasRun = false;

      const cancelAnim = () => {
        if (animFrameId !== null) {
          window.cancelAnimationFrame(animFrameId);
          animFrameId = null;
        }
      };

      const startCount = () => {
        cancelAnim();
        const startTime = performance.now();
        const durationMs = duration * 1000;

        const step = (now: number) => {
          const t = Math.min(1, (now - startTime) / durationMs);
          // Ease-out cubic
          const eased = 1 - Math.pow(1 - t, 3);
          const current = Math.floor(targetValue * eased);
          element.textContent = current.toLocaleString() + suffix;
          if (t < 1) {
            animFrameId = window.requestAnimationFrame(step);
          } else {
            element.textContent = targetValue.toLocaleString() + suffix;
            animFrameId = null;
          }
        };

        animFrameId = window.requestAnimationFrame(step);
      };

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting && !hasRun) {
            hasRun = true;
            startCount();
          } else if (!entry.isIntersecting && entry.boundingClientRect.top > 0) {
            hasRun = false;
            cancelAnim();
            element.textContent = targetValue.toLocaleString() + suffix;
          }
        },
        { threshold: 0.1 }
      );
      observer.observe(element);

      cleanupsRef.current.push(() => {
        observer.disconnect();
        cancelAnim();
        element.removeAttribute("data-animated");
      });
    },
    []
  );

  /**
   * Stagger entrance: multiple elements enter sequentially with GPU transitions.
   */
  const staggerIn = useCallback(
    (elements: (HTMLElement | null)[], staggerDelay = 0.08, y = 36) => {
      if (typeof window === "undefined") return;
      const validElements = elements.filter(
        (el): el is HTMLElement => el !== null
      );
      if (validElements.length === 0) return;
      if (validElements[0].getAttribute("data-animated")) return;

      if (prefersReducedMotion()) {
        validElements.forEach((el) => {
          el.setAttribute("data-animated", "true");
          el.style.opacity = "1";
          el.style.transform = "none";
        });
        cleanupsRef.current.push(() => {
          validElements.forEach((el) => {
            el.removeAttribute("data-animated");
            el.style.opacity = "";
            el.style.transform = "";
          });
        });
        return;
      }

      const hide = () => {
        validElements.forEach((el) => {
          el.style.willChange = "transform, opacity";
          el.style.opacity = "0";
          el.style.transform = `translate3d(0, ${y}px, 0)`;
        });
      };

      const show = () => {
        validElements.forEach((el) => {
          el.style.opacity = "1";
          el.style.transform = "translate3d(0, 0, 0)";
        });
      };

      const endHandlers = new Map<HTMLElement, (e: TransitionEvent) => void>();
      validElements.forEach((el, idx) => {
        el.setAttribute("data-animated", "true");
        el.style.transition = `opacity 0.75s ${EASE_OUT} ${idx * staggerDelay}s, transform 0.75s ${EASE_OUT} ${idx * staggerDelay}s`;
        const handler = (e: TransitionEvent) => {
          if (e.target === el && el.style.opacity === "1") {
            el.style.willChange = "";
          }
        };
        endHandlers.set(el, handler);
        el.addEventListener("transitionend", handler);
      });

      hide();

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            show();
          } else if (entry.boundingClientRect.top > 0) {
            hide();
          }
        },
        { threshold: 0.01, rootMargin: "0px 0px -8% 0px" }
      );
      observer.observe(validElements[0]);

      cleanupsRef.current.push(() => {
        observer.disconnect();
        validElements.forEach((el) => {
          const handler = endHandlers.get(el);
          if (handler) el.removeEventListener("transitionend", handler);
          el.removeAttribute("data-animated");
          el.style.opacity = "";
          el.style.transform = "";
          el.style.transition = "";
          el.style.willChange = "";
        });
      });
    },
    []
  );

  /**
   * Line reveal: horizontal border line scales from 0 to full width on scroll.
   */
  const lineReveal = useCallback((element: HTMLElement | null) => {
    if (!element || typeof window === "undefined") return;
    if (element.getAttribute("data-animated")) return;
    element.setAttribute("data-animated", "true");

    if (prefersReducedMotion()) {
      element.style.transform = "scaleX(1)";
      cleanupsRef.current.push(() => {
        element.removeAttribute("data-animated");
        element.style.transform = "";
      });
      return;
    }

    element.style.transformOrigin = "left center";
    element.style.transform = "scaleX(0)";
    let inView = false;

    const update = () => {
      if (!inView) return;
      const rect = element.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const start = vh * 0.9;
      const end = vh * 0.5;
      const progress = (start - rect.top) / (start - end);
      const clamped = Math.max(0, Math.min(1, progress));
      element.style.transform = `scaleX(${clamped.toFixed(3)})`;
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) {
          element.style.willChange = "transform";
          addScrollTask(update);
        } else {
          removeScrollTask(update);
          element.style.willChange = "";
        }
      },
      { rootMargin: "100px 0px 100px 0px" }
    );
    observer.observe(element);

    cleanupsRef.current.push(() => {
      observer.disconnect();
      removeScrollTask(update);
      element.removeAttribute("data-animated");
      element.style.transform = "";
      element.style.transformOrigin = "";
      element.style.willChange = "";
    });
  }, []);

  return { fadeUp, textReveal, parallax, counterUp, staggerIn, lineReveal };
}
