import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { formatRupiah, type ActiveOrderState } from "./checkout-state";
import styles from "./checkout.module.css";

interface CompletionStepProps {
  order: ActiveOrderState;
  headingRef?: React.RefObject<HTMLHeadingElement | null>;
}

export function CompletionStep({ order, headingRef }: CompletionStepProps) {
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
        <Link href="/myprofile" className={styles.btnGold}>
          <span>Buka profil saya</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
