import React from "react";

export default function AcaraLoading() {
  return (
    <div
      className="min-h-[75vh] bg-white dark:bg-[#2c2c2c] animate-pulse"
      aria-busy="true"
      aria-label="Memuat agenda acara"
    >
      <section className="border-b border-[#2c2c2c]/15 dark:border-white/15 py-16 md:py-24 px-6">
        <div className="max-w-7xl mx-auto space-y-4">
          <div className="h-5 w-44 bg-zinc-200 dark:bg-zinc-700" />
          <div className="h-12 w-2/3 bg-zinc-200 dark:bg-zinc-700" />
          <div className="h-4 w-1/2 bg-zinc-200 dark:bg-zinc-700" />
        </div>
      </section>
      <section className="py-12 px-6 max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="border border-current/15 p-5 space-y-4">
            <div className="aspect-video bg-zinc-200 dark:bg-zinc-700" />
            <div className="h-5 w-3/4 bg-zinc-200 dark:bg-zinc-700" />
            <div className="h-4 w-full bg-zinc-200 dark:bg-zinc-700" />
            <div className="h-4 w-1/2 bg-zinc-200 dark:bg-zinc-700" />
          </div>
        ))}
      </section>
    </div>
  );
}
