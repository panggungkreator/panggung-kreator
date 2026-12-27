"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import styles from "./home.module.css";

type StudioTab = "tele" | "stages" | "heat";

interface StageInfo {
  num: string;
  mode: string;
  name: string;
  desc: string;
  label: string;
  pct: number;
}

const STAGES: StageInfo[] = [
  {
    num: "01",
    mode: "Audio",
    name: "On Air",
    desc: "Penyiar radio · Tempo & kelancaran",
    label: "Stage 01: On Air",
    pct: 17,
  },
  {
    num: "02",
    mode: "Audio",
    name: "Golden Voice",
    desc: "Voice over · Intonasi & artikulasi",
    label: "Stage 02: Golden Voice",
    pct: 34,
  },
  {
    num: "03",
    mode: "Aktif",
    name: "The Storyteller",
    desc: "Podcaster · Struktur cerita",
    label: "Stage 03: The Storyteller",
    pct: 50,
  },
  {
    num: "04",
    mode: "Video",
    name: "On Camera",
    desc: "Host · Gestur & karakter",
    label: "Stage 04: On Camera",
    pct: 67,
  },
  {
    num: "05",
    mode: "Video",
    name: "Penghidup Suasana",
    desc: "MC · Interaksi & energi",
    label: "Stage 05: Penghidup Suasana",
    pct: 84,
  },
  {
    num: "06",
    mode: "Video",
    name: "Penggerak",
    desc: "Pitching · Daya meyakinkan",
    label: "Stage 06: Penggerak",
    pct: 100,
  },
];

const HEATMAP_SAMPLE: ("empty" | "hadir" | "tampil")[] = [
  "hadir",
  "tampil",
  "empty",
  "hadir",
  "hadir",
  "tampil",
  "hadir",
  "empty",
  "hadir",
  "tampil",
  "hadir",
  "hadir",
  "tampil",
  "empty",
  "empty",
  "empty",
];

interface MembershipStudioSectionProps {
  membershipRegistrationOpen: boolean | null;
}

export function MembershipStudioSection({
  membershipRegistrationOpen,
}: MembershipStudioSectionProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>("tele");
  const [selectedStageIdx, setSelectedStageIdx] = useState(2);

  const [tpRunning, setTpRunning] = useState(false);
  const [tpHolding, setTpHolding] = useState(false);
  const [tpSeconds, setTpSeconds] = useState(0);
  const scriptRef = useRef<HTMLDivElement>(null);

  const holdTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const elapsedRef = useRef<number>(0);

  useEffect(() => {
    if (!tpRunning) {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastFrameRef.current = null;
      return;
    }

    const MAX_SECONDS = 60;
    const script = scriptRef.current;
    const view = script?.parentElement;
    if (!script || !view) return;

    let distance = 0;
    const measure = () => {
      distance = Math.max(0, script.offsetHeight + 2 * script.offsetTop - view.clientHeight);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(script);
    observer.observe(view);
    measure();

    const step = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dt = Math.min(0.1, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      elapsedRef.current = Math.min(MAX_SECONDS, elapsedRef.current + dt);
      const nextSec = Math.floor(elapsedRef.current);
      setTpSeconds((prev) => (prev === nextSec ? prev : nextSec));
      const offset = distance * (elapsedRef.current / MAX_SECONDS);
      script.style.transform = `translate3d(0, -${offset}px, 0)`;

      if (elapsedRef.current >= MAX_SECONDS) {
        setTpRunning(false);
        rafRef.current = null;
        return;
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);

    return () => {
      observer.disconnect();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastFrameRef.current = null;
    };
  }, [tpRunning]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
      }
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handleStartHold = () => {
    if (tpRunning) {
      setTpRunning(false);
      return;
    }
    if (tpSeconds >= 60) handleResetTeleprompter();
    setTpHolding(true);
    holdTimerRef.current = window.setTimeout(() => {
      setTpHolding(false);
      setTpRunning(true);
      holdTimerRef.current = null;
    }, 700);
  };

  const handleCancelHold = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (!tpRunning) {
      setTpHolding(false);
    }
  };

  const handleHoldKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (e.repeat) return;
      if (tpSeconds >= 60) handleResetTeleprompter();
      handleCancelHold();
      setTpRunning((prev) => !prev);
    }
  };

  const handleResetTeleprompter = () => {
    handleCancelHold();
    setTpRunning(false);
    elapsedRef.current = 0;
    setTpSeconds(0);
    scriptRef.current?.style.removeProperty("transform");
  };

  const selectedStage = STAGES[selectedStageIdx];
  const registrationClosed = membershipRegistrationOpen === false;
  const formattedTimer = `${String(Math.floor(tpSeconds / 60)).padStart(
    2,
    "0"
  )}:${String(tpSeconds % 60).padStart(2, "0")} / 01:00`;

  const holdButtonLabel = tpRunning
    ? "Jeda latihan"
    : tpHolding
      ? "Menyiapkan ON AIR..."
      : tpSeconds >= 60
        ? "Selesai · Ulang"
        : "Tahan untuk ON AIR";

  return (
    <section
      id="membership"
      aria-labelledby="membership-heading"
      className={`${styles.stageBand} scroll-mt-20`}
    >
      <div className={`${styles.wrap} ${styles.stageGrid}`}>
        <div>
          <h2
            id="membership-heading"
            className={styles.h2Ed}
            style={{ color: "#FFFFFF" }}
          >
            Masuk lebih dalam,
            <br />
            <span style={{ color: "var(--ink-dark-muted)" }}>
              tumbuh lebih terarah.
            </span>
          </h2>
          <p className={styles.pLead}>
            Satu akun untuk akses grup mingguan anggota, rekam jejak kehadiran,
            studio teleprompter, misi 6 Stage, dan portofolio performer.
          </p>

          <ul className={styles.stageBenefits}>
            <li>
              <strong>Grup WA Anggota</strong>
              <span>
                Akses jadwal kegiatan rutin mingguan komunitas di Bandung.
              </span>
            </li>
            <li>
              <strong>Materi &amp; E-Journal</strong>
              <span>
                Panduan latihan berkala dan materi terkurasi dari mentor.
              </span>
            </li>
            <li>
              <strong>Latihan &amp; Progres</strong>
              <span>
                Rekam jejak kehadiran, misi per Stage, dan teleprompter mandiri.
              </span>
            </li>
            <li>
              <strong>Jejaring &amp; Performer</strong>
              <span>
                Sesi networking anggota dan etalase portofolio publik berizin.
              </span>
            </li>
          </ul>

          {registrationClosed && (
            <p className="mb-5 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-zinc-200">
              Pendaftaran keanggotaan saat ini sedang ditutup. Kamu tetap bisa
              mengikuti webinar atau workshop publik yang tersedia.
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            {registrationClosed ? (
              <>
                <Link
                  href="/acara"
                  className={`${styles.btn} ${styles.btnGold}`}
                >
                  Lihat acara publik
                </Link>
                <Link
                  href="/registration"
                  className={`${styles.btn} ${styles.btnGlass}`}
                >
                  Lihat info membership
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/registration"
                  className={`${styles.btn} ${styles.btnGold}`}
                >
                  Lihat pilihan membership
                </Link>
                <a
                  href="#agenda"
                  className={`${styles.btn} ${styles.btnGlass}`}
                >
                  Coba ikut workshop dulu
                </a>
              </>
            )}
          </div>
        </div>

        <div
          className={styles.studioPanel}
          aria-label="Pratinjau interaktif portal member"
        >
          <div className={styles.studioBar}>
            <div className={styles.studioTabs} role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "tele"}
                onClick={() => setActiveTab("tele")}
                className={`${styles.studioTab} ${
                  activeTab === "tele" ? styles.studioTabActive : ""
                }`}
              >
                Teleprompter
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "stages"}
                onClick={() => {
                  handleResetTeleprompter();
                  setActiveTab("stages");
                }}
                className={`${styles.studioTab} ${
                  activeTab === "stages" ? styles.studioTabActive : ""
                }`}
              >
                6 Stage
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "heat"}
                onClick={() => {
                  handleResetTeleprompter();
                  setActiveTab("heat");
                }}
                className={`${styles.studioTab} ${
                  activeTab === "heat" ? styles.studioTabActive : ""
                }`}
              >
                Jejak Hadir
              </button>
            </div>
            <span className="text-[11.5px] text-[var(--ink-dark-muted)]">
              Pratinjau fitur member
            </span>
          </div>

          {activeTab === "tele" && (
            <div className="pt-5">
              <div className={styles.tpBox}>
                <div className={styles.tpTop}>
                  <span
                    className={`${styles.onAir} ${
                      tpRunning ? styles.onAirLive : ""
                    }`}
                  >
                    <i />
                    <span>
                      {tpRunning
                        ? "ON AIR · PRATINJAU"
                        : "STANDBY · STUDIO"}
                    </span>
                  </span>
                  <span className={`${styles.tpTimer} ${styles.tnum}`}>
                    {formattedTimer}
                  </span>
                </div>

                <div className={styles.tpView}>
                  <div
                    className={`${styles.tpText} ${
                      tpRunning ? styles.tpTextRunning : ""
                    }`}
                    ref={scriptRef}
                  >
                    Halo semuanya, ini latihan perkenalan 60 detik.
                    <br />
                    <br />
                    Dulu setiap kali diminta presentasi, kalimat pertamaku
                    sering terhenti karena gugup.
                    <br />
                    <br />
                    Hari ini aku melatih jeda yang tenang, artikulasi jelas, dan
                    menutup pesan dengan ajakan yang mudah diingat.
                  </div>
                </div>

                <div className={styles.tpCtrl}>
                  <div className={styles.tpBtnGroup}>
                    <button
                      type="button"
                      onPointerDown={handleStartHold}
                      onPointerUp={handleCancelHold}
                      onPointerLeave={handleCancelHold}
                      onPointerCancel={handleCancelHold}
                      onKeyDown={handleHoldKeyDown}
                      className={`${styles.holdBtn} ${
                        tpHolding ? styles.holdBtnHolding : ""
                      } ${tpRunning ? styles.holdBtnLive : ""}`}
                    >
                      <span className={styles.holdFill} aria-hidden="true" />
                      <span className={styles.holdBtnLabel}>
                        {holdButtonLabel}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResetTeleprompter}
                      className={`${styles.btn} ${styles.btnGlass}`}
                      style={{
                        padding: "0 14px",
                        fontSize: 13,
                      }}
                    >
                      Ulang
                    </button>
                  </div>
                  <span className="text-[11.5px] text-[var(--ink-dark-muted)]">
                    Tahan 0,7 dtk (atau tekan Enter)
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === "stages" && (
            <div className="pt-5">
              <div className="flex items-baseline justify-between gap-2">
                <strong
                  style={{
                    fontFamily: "var(--font-display), var(--font-jakarta), sans-serif",
                    fontSize: 17,
                  }}
                >
                  {selectedStage.label}
                </strong>
                <span
                  className={styles.tnum}
                  style={{
                    color: "var(--gold)",
                    fontWeight: 700,
                    fontSize: 14,
                  }}
                >
                  {selectedStage.pct}%
                </span>
              </div>

              <div className={styles.progTrack}>
                <div
                  className={styles.progFill}
                  style={{ width: `${selectedStage.pct}%` }}
                />
              </div>

              <div className={styles.stageRows}>
                {STAGES.map((stage, idx) => {
                  const isSelected = idx === selectedStageIdx;
                  return (
                    <button
                      key={stage.num}
                      type="button"
                      onClick={() => setSelectedStageIdx(idx)}
                      className={`${styles.stageBtn} ${
                        isSelected ? styles.stageBtnSelected : ""
                      }`}
                    >
                      <div className={styles.sbMeta}>
                        <span>{stage.num}</span>
                        <span
                          style={
                            stage.mode === "Aktif"
                              ? { color: "var(--gold)" }
                              : undefined
                          }
                        >
                          {stage.mode}
                        </span>
                      </div>
                      <div className={styles.sbName}>{stage.name}</div>
                      <div className={styles.sbDesc}>{stage.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "heat" && (
            <div className="pt-5">
              <div className="flex items-baseline justify-between gap-2">
                <strong
                  style={{
                    fontFamily: "var(--font-display), var(--font-jakarta), sans-serif",
                    fontSize: 17,
                  }}
                >
                  Rekam jejak 16 sesi (contoh)
                </strong>
                <span
                  className={styles.tnum}
                  style={{
                    fontSize: 13,
                    color: "var(--gold)",
                    fontWeight: 600,
                  }}
                >
                  Contoh pratinjau
                </span>
              </div>

              <div
                className={styles.hmGrid}
                aria-label="Contoh heatmap 16 sesi"
              >
                {HEATMAP_SAMPLE.map((status, idx) => (
                  <div
                    key={idx}
                    className={`${styles.hmCell} ${
                      status === "hadir"
                        ? styles.hmHadir
                        : status === "tampil"
                          ? styles.hmTampil
                          : ""
                    }`}
                  />
                ))}
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-[var(--ink-dark-muted)]">
                <span>Hijau: hadir kegiatan</span>
                <span>Emas: berani tampil / praktik</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
