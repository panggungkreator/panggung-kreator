import React from "react";

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="pk-shell bg-[var(--pk-canvas)] text-[var(--pk-ink)] transition-colors duration-300 min-h-screen flex flex-col font-sans selection:bg-[var(--community-gold)] selection:text-[#0E0E10]">
      <main id="main-content" className="flex-grow">
        {children}
      </main>
    </div>
  );
}
