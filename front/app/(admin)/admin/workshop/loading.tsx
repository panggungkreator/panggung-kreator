import React from "react";

export default function WorkshopLoading() {
  return (
    <div className="space-y-6 pb-28 md:pb-12 animate-pulse">
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border-default/60">
        <div className="space-y-2">
          <div className="h-2.5 w-24 rounded bg-bg-well" />
          <div className="h-7 w-56 rounded-lg bg-bg-well" />
          <div className="h-3.5 w-80 max-w-full rounded bg-bg-well" />
        </div>
        <div className="flex items-center gap-3">
          <div className="h-9 w-full sm:w-64 rounded-full bg-bg-well" />
          <div className="hidden sm:block h-9 w-36 rounded-full bg-bg-well" />
        </div>
      </div>

      {/* Filter strip skeleton */}
      <div className="h-12 w-full rounded-2xl bg-bg-well/70 border border-border-default/50" />

      {/* Desktop table skeleton */}
      <div className="hidden md:block bg-bg-card border border-border-default rounded-2xl overflow-hidden">
        <div className="h-12 bg-bg-well/50 border-b border-border-default" />
        <div className="divide-y divide-border-default/40">
          {[1, 2, 3, 4, 5].map((row) => (
            <div key={row} className="h-16 px-6 flex items-center justify-between gap-4">
              <div className="space-y-1.5 flex-1">
                <div className="h-3.5 w-52 rounded bg-bg-well" />
                <div className="h-2.5 w-32 rounded bg-bg-well" />
              </div>
              <div className="h-5 w-16 rounded-xl bg-bg-well" />
              <div className="h-4 w-24 rounded bg-bg-well" />
              <div className="h-4 w-20 rounded bg-bg-well" />
              <div className="h-4 w-14 rounded bg-bg-well" />
              <div className="h-6 w-16 rounded-xl bg-bg-well" />
              <div className="h-7 w-20 rounded-lg bg-bg-well" />
            </div>
          ))}
        </div>
      </div>

      {/* Mobile card skeleton */}
      <div className="md:hidden space-y-3.5">
        {[1, 2, 3].map((card) => (
          <div
            key={card}
            className="bg-bg-card border border-border-default/70 rounded-3xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-5 w-16 rounded-xl bg-bg-well" />
              <div className="h-5 w-14 rounded-xl bg-bg-well" />
            </div>
            <div className="space-y-1.5">
              <div className="h-4 w-3/4 rounded bg-bg-well" />
              <div className="h-3 w-1/2 rounded bg-bg-well" />
            </div>
            <div className="h-10 rounded-xl bg-bg-well/60" />
          </div>
        ))}
      </div>
    </div>
  );
}
