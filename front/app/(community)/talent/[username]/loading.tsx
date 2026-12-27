import React from "react";
import styles from "./profile.module.css";

export default function PerformerDetailLoading() {
  return (
    <div className={styles.page} aria-busy="true" aria-label="Memuat profil Performer">
      <div className={`${styles.wrap} ${styles.skeletonPulse}`}>
        <div className={styles.topNav}>
          <div className={styles.skeletonBlock} style={{ width: 220, height: 44 }} />
        </div>

        <div className={styles.hero}>
          <div className={styles.portraitWrap} />

          <div className={styles.identity}>
            <div className={styles.skeletonBlock} style={{ width: "68%", height: 52 }} />
            <div className={styles.skeletonBlock} style={{ width: "48%", height: 22 }} />
            <div className={styles.skeletonBlock} style={{ width: "86%", height: 76 }} />
            <div className={styles.skeletonBlock} style={{ width: "70%", height: 96 }} />
          </div>
        </div>

        <div className={styles.section}>
          <div className={styles.skeletonBlock} style={{ width: 180, height: 32, marginBottom: 20 }} />
          <div className={styles.skeletonBlock} style={{ width: "100%", height: 112 }} />
        </div>
      </div>
    </div>
  );
}
