import { useEffect, useRef, useState, type KeyboardEvent } from "react";

export function useStoryTabs(id: string, count: number) {
  const runwayRef = useRef<HTMLElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    const runway = runwayRef.current;
    const stage = runway?.firstElementChild;
    if (!runway || !(stage instanceof HTMLElement)) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    function update() {
      frame = 0;
      if (!runway || !(stage instanceof HTMLElement)) return;
      // The mobile browser toolbar can change innerHeight independently of svh.
      const height = stage.offsetHeight;
      const tabsOnly = reduced.matches || height > window.innerHeight + 1;
      setManual(tabsOnly);
      const travel = runway.clientHeight - height;
      if (tabsOnly || travel <= 0) return;
      const fraction = Math.min(1, Math.max(0, -runway.getBoundingClientRect().top / travel));
      setProgress(Math.round(fraction * 100));
      setActiveIdx(Math.min(count - 1, Math.floor(fraction * count)));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(stage);
    observer.observe(runway);
    reduced.addEventListener("change", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      reduced.removeEventListener("change", schedule);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [count]);

  function select(index: number) {
    const runway = runwayRef.current;
    const stage = runway?.firstElementChild;
    if (manual || !runway || !(stage instanceof HTMLElement)) {
      setActiveIdx(index);
      return;
    }
    const travel = runway.clientHeight - stage.offsetHeight;
    window.scrollTo({
      top: runway.getBoundingClientRect().top + window.scrollY + travel * (index + 0.18) / count,
      behavior: "smooth",
    });
  }

  function tabProps(index: number) {
    return {
      id: `${id}-tab-${index}`,
      "aria-controls": `${id}-panel-${index}`,
      "aria-selected": index === activeIdx,
      tabIndex: index === activeIdx ? 0 : -1,
      onClick: () => select(index),
      onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
        const targets: Record<string, number> = {
          ArrowLeft: (index + count - 1) % count,
          ArrowRight: (index + 1) % count,
          Home: 0,
          End: count - 1,
        };
        const next = targets[event.key];
        if (next === undefined) return;
        event.preventDefault();
        document.getElementById(`${id}-tab-${next}`)?.focus({ preventScroll: true });
        select(next);
      },
    };
  }

  function panelProps(index: number) {
    return {
      id: `${id}-panel-${index}`,
      role: "tabpanel",
      "aria-labelledby": `${id}-tab-${index}`,
      "aria-hidden": index !== activeIdx,
    };
  }

  return {
    runwayRef,
    activeIdx,
    manual,
    tabProps,
    panelProps,
    progress: manual ? ((activeIdx + 1) * 100) / count : progress,
  };
}
