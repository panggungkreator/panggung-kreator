import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import styles from "./profile.module.css";

export default function PerformerNotFound() {
  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <div className={`${styles.stateBox} ${styles.stateBoxCentered}`}>
          <h1 className={styles.stateTitle}>Performer tidak ditemukan</h1>
          <p className={styles.stateBody}>
            Profil Performer yang dicari tidak tersedia atau belum memenuhi ketentuan publikasi.
          </p>
          <div className={styles.stateActions}>
            <Link href="/talent" className={styles.ctaButton}>
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Kembali ke Direktori Performer</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
