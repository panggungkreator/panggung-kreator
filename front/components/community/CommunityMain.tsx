"use client";

import React from "react";
import { usePathname } from "next/navigation";

export function CommunityMain({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";

  return (
    <main
      id="main-content"
      className={`flex-grow ${isHome ? "pt-0" : "pt-[72px]"}`}
    >
      {children}
    </main>
  );
}
