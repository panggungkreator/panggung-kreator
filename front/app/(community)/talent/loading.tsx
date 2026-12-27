import React from "react";
import styles from "./performer.module.css";

export default function TalentDirectoryLoading() {
  return (
    <div className={styles.page} aria-busy="true" aria-label="Memuat direktori Performer">
      <div className={`${styles.wrap} ${styles.skeletonPulse}`}>
        <div className={styles.header}>
          <div className={styles.skeletonHeader} />
          <div className={styles.skeletonLead} />
        </div>

        <div className={styles.skeletonField} />

        <div className={styles.grid}>
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className={styles.card}>
              <div className={styles.skeletonMedia} />
              <div className={styles.body}>
                <div className={styles.skeletonLine} />
                <div className={styles.skeletonLineShort} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
