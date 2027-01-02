"use client";

import React, { useEffect, useState } from "react";
import { X, Lock } from "lucide-react";
import s from "./detail.module.css";

interface MobileTicketDockProps {
  priceLabel: string;
  subLabel: string;
  ctaLabel: string;
  canRegister: boolean;
  registerHref?: string | null;
  isManualWhatsapp?: boolean;
  manualWaUrl?: string | null;
  children: React.ReactNode;
}

export function MobileTicketDock({
  priceLabel,
  subLabel,
  ctaLabel,
  canRegister,
  registerHref = null,
  isManualWhatsapp = false,
  manualWaUrl = null,
  children,
}: MobileTicketDockProps) {
  const [open, setOpen] = useState(false);
  const [rendered, setRendered] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setVisible(false);
    } else {
      setVisible(false);
      const timer = setTimeout(() => setRendered(false), 300);
      return () => clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !rendered) return;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setVisible(true));
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [open, rendered]);

  useEffect(() => {
    if (!rendered) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [rendered]);

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className={s.sidebar} aria-label="Pendaftaran dan tiket">
        {children}
      </aside>

      {/* Mobile Sticky Bottom Bar (<= 1024px) */}
      <div className={s.mobileBar} role="region" aria-label="Ringkasan tiket">
        <div className={s.mobileBarPrice}>
          <span className={s.mobileBarSub}>{subLabel}</span>
          <strong className={s.mobileBarAmount}>{priceLabel}</strong>
        </div>

        {isManualWhatsapp && manualWaUrl ? (
          <a
            href={manualWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={s.mobileBarCta}
          >
            Hubungi WhatsApp
          </a>
        ) : canRegister && registerHref ? (
          <a href={registerHref} className={s.mobileBarCta}>
            {ctaLabel}
          </a>
        ) : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={s.mobileBarCta}
            data-disabled={!canRegister || undefined}
          >
            {!canRegister && <Lock size={14} aria-hidden="true" />}
            <span>{canRegister ? ctaLabel : "Lihat Tiket"}</span>
          </button>
        )}
      </div>

      {/* Mobile Bottom Sheet Drawer */}
      {rendered && (
        <div
          className={`${s.sheetOverlay} ${visible ? s.sheetOverlayVisible : ""}`}
          role="dialog"
          aria-modal="true"
          aria-label="Pendaftaran dan tiket"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className={`${s.sheetPanel} ${visible ? s.sheetPanelVisible : ""}`}>
            <div className={s.sheetHeader}>
              <span className={s.sheetHandle} aria-hidden="true" />
              <div className={s.sheetHeaderRow}>
                <span className={s.sheetTitle}>Tiket &amp; Pendaftaran</span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup panel tiket"
                  className={s.sheetClose}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className={s.sheetBody}>{children}</div>
          </div>
        </div>
      )}
    </>
  );
}
