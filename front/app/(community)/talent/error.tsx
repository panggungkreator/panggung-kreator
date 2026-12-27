"use client";

import React, { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import styles from "./performer.module.css";

interface TalentDirectoryErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function TalentDirectoryError({ error, reset }: TalentDirectoryErrorProps) {
  useEffect(() => {
    console.error("[TalentDirectoryError]", error);
  }, [error]);

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <header className={styles.header}>
          <h1 className={styles.title}>
            Temukan <span className={styles.titleMuted}>Performer</span>
          </h1>
        </header>

        <div className={styles.stateBox} role="alert">
          <h2 className={styles.stateTitle}>Direktori belum dapat dimuat</h2>
          <p className={styles.stateBody}>
            Terjadi gangguan saat memuat halaman direktori Performer. Silakan coba lagi.
          </p>
          <div className={styles.stateActions}>
            <button
              type="button"
              onClick={reset}
              className={`${styles.button} ${styles.buttonPrimary}`}
            >
              <RotateCcw size={16} aria-hidden="true" />
              <span>Coba lagi</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
