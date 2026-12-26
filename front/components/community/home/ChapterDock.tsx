"use client";

import { useEffect, useState } from "react";

const DOCK_ITEMS = [
  { id: "cerita", label: "Cerita" },
  { id: "portofolio-komunitas", label: "Kegiatan" },
  { id: "membership", label: "Membership" },
  { id: "agenda", label: "Agenda" },
  { id: "kerja-sama", label: "Kerja Sama" },
  { id: "talent", label: "Talent" },
  { id: "faq", label: "FAQ" },
] as const;

export function ChapterDock() {
  const [visible, setVisible] = useState(false);
  const [activeId, setActiveId] = useState<string>("cerita");
  const [availableIds, setAvailableIds] = useState<Set<string>>(
    () => new Set(DOCK_ITEMS.map((item) => item.id))
  );

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      const nearFooter = y + window.innerHeight > docHeight - 240;
      const heroEl = document.getElementById("hero-section");
      const heroHalf = heroEl
        ? heroEl.offsetHeight * 0.5
        : Math.max(420, window.innerHeight * 0.45);
      setVisible(y >= heroHalf && !nearFooter);

      const aim = window.innerHeight * 0.42;
      let current = "cerita";
      DOCK_ITEMS.forEach((item) => {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= aim) {
          current = item.id;
        }
      });
      setActiveId(current);
    };

    const initRaf = window.requestAnimationFrame(() => {
      const existing = new Set<string>();
      DOCK_ITEMS.forEach((item) => {
        if (document.getElementById(item.id)) {
          existing.add(item.id);
        }
      });
      setAvailableIds(existing);
      onScroll();
    });

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(initRaf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const items = DOCK_ITEMS.filter((item) => availableIds.has(item.id));
  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Navigasi bagian beranda"
      className={`group hidden lg:flex fixed right-3.5 2xl:right-5 top-1/2 -translate-y-1/2 z-40 flex-col items-end gap-0.5 py-2.5 px-2 bg-[#111110]/86 backdrop-blur-md border border-white/12 shadow-[0_20px_48px_-20px_rgba(0,0,0,0.55)] transition-[opacity,transform] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible
          ? "opacity-100 translate-x-0 pointer-events-auto"
          : "opacity-0 translate-x-6 pointer-events-none"
      }`}
    >
      {items.map((item) => {
        const active = activeId === item.id;
        return (
          <a
            key={item.id}
            href={`#${item.id}`}
            aria-label={item.label}
            aria-current={active ? "location" : undefined}
            className={`group/item relative flex items-center justify-end gap-2.5 w-full px-1.5 2xl:px-2.5 group-hover:px-2.5 group-focus-within:px-2.5 py-1.5 font-mono text-[9.5px] uppercase tracking-[0.16em] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-[var(--community-gold)] ${
              active
                ? "text-[#F3F1EB] font-bold bg-white/[0.06]"
                : "text-[#A7A399] hover:text-[#F3F1EB] hover:bg-white/[0.04]"
            }`}
          >
            {/* Slim tick rail on 1024-1535px (zero overlap at 1440px), expands smoothly on hover/focus; always visible on 2xl+ */}
            <span
              className={`whitespace-nowrap hidden 2xl:inline group-hover:inline group-focus-within:inline transition-opacity duration-200 ${
                active ? "opacity-100" : "opacity-80 group-hover/item:opacity-100"
              }`}
            >
              {item.label}
            </span>
            <span
              aria-hidden="true"
              className={`shrink-0 transition-all duration-250 ${
                active
                  ? "w-4 h-[2px] bg-[var(--community-gold)]"
                  : "w-2 h-[1.5px] bg-white/35 group-hover/item:w-3 group-hover/item:bg-white/80"
              }`}
            />
          </a>
        );
      })}
    </nav>
  );
}
