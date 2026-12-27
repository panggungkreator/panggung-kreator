"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, MicVocal, RotateCcw, Search, X } from "lucide-react";
import {
  TEAM_CONTACT_HREF,
  type PerformerCard as PerformerCardData,
} from "@/lib/performers/public-profile";
import {
  buildDirectoryHref,
  buildPerformerDetailHref,
  filterPerformers,
  readDirectoryQuery,
} from "@/lib/performers/filter";
import { PerformerCard } from "./PerformerCard";
import styles from "./performer.module.css";

const LAST_SELECTED_STORAGE_KEY = "pk:last-performer";

interface DirectoryClientProps {
  status: "ok" | "error";
  performers: PerformerCardData[];
  initialQuery: string;
}

export function DirectoryClient({
  status,
  performers,
  initialQuery,
}: DirectoryClientProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const searchRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const filteredPerformers = useMemo(
    () => filterPerformers(performers, query),
    [performers, query]
  );

  useEffect(() => {
    const handlePopState = () => {
      setQuery(readDirectoryQuery(new URLSearchParams(window.location.search)));
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Pulihkan fokus ke kartu Performer terakhir saat kembali dari halaman detail
  useEffect(() => {
    if (status !== "ok") return;
    try {
      const lastUsername = window.sessionStorage.getItem(LAST_SELECTED_STORAGE_KEY);
      if (!lastUsername) return;
      const cardEl = gridRef.current?.querySelector<HTMLAnchorElement>(
        `a[data-performer-card="${CSS.escape(lastUsername)}"]`
      );
      if (cardEl) {
        cardEl.focus();
      }
      window.sessionStorage.removeItem(LAST_SELECTED_STORAGE_KEY);
    } catch {
      // Abaikan jika sessionStorage tidak tersedia
    }
  }, [status]);

  const updateQuery = (next: string) => {
    setQuery(next);
    const href = buildDirectoryHref(next);
    if (href !== window.location.pathname + window.location.search) {
      window.history.replaceState(null, "", href);
    }
  };

  const handleReset = () => {
    updateQuery("");
    searchRef.current?.focus();
  };

  const handleSelectCard = (username: string) => {
    try {
      window.sessionStorage.setItem(LAST_SELECTED_STORAGE_KEY, username);
    } catch {
      // Abaikan jika sessionStorage diblokir
    }
  };

  if (status === "error") {
    return (
      <div className={styles.stateBox} role="alert">
        <h2 className={styles.stateTitle}>Direktori belum dapat dimuat</h2>
        <p className={styles.stateBody}>
          Terjadi gangguan saat mengambil daftar Performer. Muat ulang halaman untuk mencoba kembali.
        </p>
        <div className={styles.stateActions}>
          <button
            type="button"
            className={`${styles.button} ${styles.buttonPrimary}`}
            onClick={() => router.refresh()}
          >
            <RotateCcw size={16} aria-hidden="true" />
            <span>Coba lagi</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div role="search" className={styles.inputWrap}>
        <Search size={22} className={styles.searchIcon} aria-hidden="true" />
        <input
          ref={searchRef}
          type="search"
          aria-label="Cari Performer"
          value={query}
          onChange={(e) => updateQuery(e.target.value)}
          placeholder="Cari Performer"
          autoComplete="off"
          className={styles.input}
        />
        {query && (
          <button type="button" aria-label="Hapus pencarian" onClick={handleReset} className={styles.clear}>
            <X size={20} aria-hidden="true" />
          </button>
        )}
      </div>

      {performers.length > 0 && (
        <p className={styles.countText} aria-live="polite" aria-atomic="true">
          {query.trim() && filteredPerformers.length + " dari "}
          {performers.length} Performer
        </p>
      )}

      {performers.length === 0 ? (
        <div className={styles.stateBox}>
          <MicVocal size={48} strokeWidth={1.5} className={styles.stateIcon} aria-hidden="true" />
          <h2 className={styles.stateTitle}>Belum ada Performer yang ditampilkan</h2>
          <p className={styles.stateBody}>
            Sedang mencari pengisi acara? Ceritakan kebutuhanmu kepada tim Panggung Kreator.
          </p>
          <Link href={TEAM_CONTACT_HREF} className={styles.button}>
            Hubungi tim <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
      ) : filteredPerformers.length === 0 ? (
        <div className={styles.stateBox}>
          <h2 className={styles.stateTitle}>Tidak ada hasil yang cocok</h2>
          <p className={styles.stateBody}>
            Coba nama lain atau gunakan kata kunci yang lebih pendek.
          </p>
          <div className={styles.stateActions}>
            <button
              type="button"
              onClick={handleReset}
              className={`${styles.button} ${styles.buttonPrimary}`}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>Tampilkan semua Performer</span>
            </button>
          </div>
        </div>
      ) : (
        <div ref={gridRef} className={styles.grid}>
          {filteredPerformers.map((performer) => (
            <PerformerCard
              key={performer.username}
              performer={performer}
              href={buildPerformerDetailHref(performer.username, query)}
              onSelect={handleSelectCard}
            />
          ))}
        </div>
      )}
    </div>
  );
}
