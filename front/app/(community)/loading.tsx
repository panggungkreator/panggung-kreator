import React from "react";

export default function CommunityGroupLoading() {
  return (
    <div
      aria-busy="true"
      className="min-h-[70vh] bg-[var(--pk-canvas)] text-[var(--pk-ink)] px-5 sm:px-6 py-14 md:py-20"
    >
      <div className="max-w-7xl mx-auto space-y-10">
        <div className="space-y-4 max-w-2xl">
          <div className="h-10 sm:h-12 w-3/4 bg-[var(--pk-well)] rounded-md motion-safe:animate-pulse" />
          <div className="h-4 w-full bg-[var(--pk-well)] rounded motion-safe:animate-pulse" />
          <div className="h-4 w-2/3 bg-[var(--pk-well)] rounded motion-safe:animate-pulse" />
        </div>
        <div className="h-56 sm:h-72 w-full bg-[var(--pk-well)] rounded-lg motion-safe:animate-pulse" />
        <p role="status" className="sr-only">
          Memuat halaman komunitas
        </p>
      </div>
    </div>
  );
}
