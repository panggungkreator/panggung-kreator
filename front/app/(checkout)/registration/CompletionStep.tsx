"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ExternalLink } from "lucide-react";
import { formatRupiah, type ActiveOrderState } from "./checkout-state";
import styles from "./checkout.module.css";

interface CompletionStepProps {
  order: ActiveOrderState;
  headingRef?: React.RefObject<HTMLHeadingElement | null>;
  autoRedirectWa?: boolean;
}

function getSafeWhatsAppInviteUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  try {
    const parsed = new URL(raw.trim());
    return parsed.origin === "https://chat.whatsapp.com" && /^\/[A-Za-z0-9]+\/?$/.test(parsed.pathname)
      ? `${parsed.origin}${parsed.pathname}`
      : null;
  } catch {
    return null;
  }
}

export function CompletionStep({
  order,
  headingRef,
  autoRedirectWa = false,
}: CompletionStepProps) {
  const safeWaUrl = getSafeWhatsAppInviteUrl(order.whatsappGroupUrl);
  const [countdown, setCountdown] = useState<number>(3);
  const [redirectCancelled, setRedirectCancelled] = useState(false);

  useEffect(() => {
    if (!autoRedirectWa || !safeWaUrl || redirectCancelled) return;

    if (countdown <= 0) {
      window.location.assign(safeWaUrl);
      return;
    }

    const timer = window.setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [autoRedirectWa, safeWaUrl, redirectCancelled, countdown]);

  return (
    <section className={styles.panel} aria-labelledby="completion-step-heading">
      <div>
        <span className={`${styles.statusBadge} ${styles.statusPaid}`}>
          <CheckCircle2 size={15} aria-hidden="true" />
          <span>Terkonfirmasi</span>
        </span>
        <h2
          id="completion-step-heading"
          ref={headingRef}
          tabIndex={-1}
          className={styles.sectionHeading}
          style={{ marginTop: 12 }}
        >
          Pembayaran berhasil
        </h2>
        <p className={styles.sectionDesc}>
          Pendaftaran membership kamu telah terkonfirmasi. Kredensial masuk dan tautan grup anggota
          dikirim ke email yang terdaftar serta dapat diakses melalui profil.
        </p>
      </div>

      {safeWaUrl && autoRedirectWa && !redirectCancelled && (
        <div className={styles.alertInfo} role="status">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%" }}>
            <span>
              {countdown > 0
                ? `Mengarahkan otomatis ke Grup WhatsApp Member dalam ${countdown} detik...`
                : "Membuka Grup WhatsApp Member..."}
            </span>
            <button
              type="button"
              onClick={() => setRedirectCancelled(true)}
              className={styles.btnOutline}
              style={{ padding: "6px 12px", fontSize: 12 }}
            >
              Batalkan
            </button>
          </div>
        </div>
      )}

      <ul className={styles.priceList}>
        <li className={styles.priceRow}>
          <span>Nomor pesanan</span>
          <span style={{ fontFamily: "var(--font-ibm-mono), monospace", fontWeight: 600 }}>
            {order.orderId}
          </span>
        </li>
        <li className={styles.priceRow}>
          <span>Paket</span>
          <span>{order.packageName}</span>
        </li>
        <li className={styles.priceRow}>
          <span>Total dibayar</span>
          <strong>{formatRupiah(order.finalAmount)}</strong>
        </li>
      </ul>

      <div className={styles.actionsRow}>
        {safeWaUrl && (
          <a
            href={safeWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.btnGold}
            style={{ backgroundColor: "#16a34a", borderColor: "#16a34a", color: "#ffffff" }}
          >
            <span>Gabung Grup WhatsApp Member</span>
            <ExternalLink size={16} aria-hidden="true" />
          </a>
        )}
        <Link href="/myprofile" className={safeWaUrl ? styles.btnOutline : styles.btnGold}>
          <span>Buka profil saya</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
