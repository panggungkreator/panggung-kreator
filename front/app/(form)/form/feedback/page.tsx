"use client";

import React, { useState, useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import Logo from "@/components/ui/Logo";
import { InputLine } from "@/components/ui/style-line/InputLine";
import { TextareaLine } from "@/components/ui/style-line/TextareaLine";
import { Checkbox } from "@/components/ui/checkbox";
import { submitFeedbackAction } from "@/lib/actions/feedback-actions";
import { scrollToFirstError } from "@/lib/formValidation";
import { Sun, Moon } from "lucide-react";

function subscribeTheme(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("theme-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("theme-change", callback);
  };
}

function getThemeSnapshot(): "light" | "dark" {
  return localStorage.getItem("theme") === "dark" ? "dark" : "light";
}

function getServerThemeSnapshot(): "light" | "dark" {
  return "light";
}

export default function FeedbackFormPage() {
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [name, setName] = useState("");
  const [kritik, setKritik] = useState("");
  const [saran, setSaran] = useState("");
  const [ide, setIde] = useState("");

  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedAsName, setSubmittedAsName] = useState("Anonymous");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [isSubmitted]);

  useEffect(() => {
    if (errorMsg) {
      scrollToFirstError();
    }
  }, [errorMsg]);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    localStorage.setItem("theme", nextTheme);
    window.dispatchEvent(new Event("theme-change"));
  };

  const handleAnonymousToggle = (checked: boolean | "indeterminate") => {
    const nextAnonymous = checked === true;
    setIsAnonymous(nextAnonymous);
    setFieldErrors((prev) => {
      if (!prev.name) return prev;
      const next = { ...prev };
      delete next.name;
      return next;
    });

    if (!nextAnonymous) {
      setTimeout(() => {
        nameInputRef.current?.focus();
      }, 0);
    }
  };

  const clearContentError = () => {
    if (errorMsg) setErrorMsg("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const nextFieldErrors: Record<string, string> = {};
    const trimmedName = name.trim();
    const trimmedKritik = kritik.trim();
    const trimmedSaran = saran.trim();
    const trimmedIde = ide.trim();

    if (!isAnonymous && !trimmedName) {
      nextFieldErrors.name = "Nama wajib diisi jika tidak mengirim sebagai Anonymous.";
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      scrollToFirstError("name");
      return;
    }

    if (!trimmedKritik && !trimmedSaran && !trimmedIde) {
      setFieldErrors({});
      setErrorMsg("Mohon isi minimal salah satu dari Kritik, Saran, atau Ide.");
      return;
    }

    setFieldErrors({});
    setIsLoading(true);

    try {
      const result = await submitFeedbackAction({
        isAnonymous,
        name: trimmedName,
        kritik: trimmedKritik,
        saran: trimmedSaran,
        ide: trimmedIde,
      });

      if (result.success) {
        setSubmittedAsName(isAnonymous ? "Anonymous" : trimmedName);
        setIsSubmitted(true);
      } else {
        setErrorMsg(result.error || "Gagal mengirim feedback. Silakan coba lagi.");
      }
    } catch (err) {
      console.error("Feedback submit error:", err);
      setErrorMsg("Terjadi kesalahan jaringan. Silakan coba lagi.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center font-sans selection:bg-black selection:text-white bg-white sm:bg-neutral-50 dark:bg-[#0A0A0A] p-0 sm:py-12 sm:px-6 lg:px-8 transition-colors duration-200">
      <div
        data-lenis-prevent
        className="max-w-2xl w-full min-h-screen sm:min-h-0 flex flex-col justify-between p-5 sm:p-8 md:p-12 bg-white dark:bg-[#121212] border-0 sm:border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white shadow-none sm:shadow-xl dark:shadow-none rounded-none relative animate-fade-in transition-colors duration-200"
      >
        {/* Top Header Row: Logo */}
        <div className="w-full pt-2 pb-4 sm:pt-0 sm:pb-0 sm:absolute sm:top-6 sm:left-6 sm:right-6 md:top-8 md:left-8 md:right-8 z-10 flex items-center justify-center sm:justify-start shrink-0">
          <Logo size="sm" isLink={true} className="text-black dark:text-white" />
        </div>

        {/* Content Area */}
        <div className="w-full flex-1 flex flex-col pt-0 sm:pt-10 md:pt-12">
          {!isSubmitted ? (
            <>
              <div className="mb-6 sm:mb-8 pt-2">
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif italic tracking-tight leading-tight mb-2 text-zinc-900 dark:text-white">
                  Suara Kamu, <br />
                  <span className="not-italic font-sans font-black tracking-wide text-zinc-700 dark:text-zinc-300 uppercase">
                    Kritik, Saran &amp; Ide
                  </span>
                </h2>
                <p className="text-xs sm:text-[13px] text-zinc-500 dark:text-zinc-400 leading-relaxed max-w-lg">
                  Bantu Panggung Kreator menjadi ruang yang lebih baik. Isi minimal salah satu kolom di bawah ini.
                </p>
              </div>

              {/* Error Message Box */}
              {errorMsg && (
                <div
                  data-error="true"
                  className="mb-6 p-3 bg-red-50 dark:bg-red-950/20 border-l-4 border-[#bc151b] text-[11px] text-red-600 dark:text-red-400 font-mono flex items-start gap-2 rounded-none animate-fade-in"
                >
                  <svg className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <div className="flex-1">{errorMsg}</div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6 animate-fade-in text-zinc-900 dark:text-white">
                {/* Nama + Anonymous Toggle */}
                <div className="space-y-3">
                  <InputLine
                    ref={nameInputRef}
                    id="name"
                    name="name"
                    label={isAnonymous ? "NAMA" : "NAMA *"}
                    placeholder="Contoh: Budi Santoso"
                    maxLength={120}
                    value={isAnonymous ? "Anonymous" : name}
                    disabled={isAnonymous}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (fieldErrors.name) {
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next.name;
                          return next;
                        });
                      }
                    }}
                    className={
                      isAnonymous
                        ? "text-zinc-400 dark:text-zinc-500 cursor-not-allowed select-none"
                        : ""
                    }
                    error={fieldErrors.name}
                  />

                  <label
                    htmlFor="isAnonymous"
                    className="inline-flex items-center gap-2.5 cursor-pointer select-none group"
                  >
                    <Checkbox
                      id="isAnonymous"
                      checked={isAnonymous}
                      onCheckedChange={handleAnonymousToggle}
                      className="rounded-none border-zinc-400 dark:border-zinc-600 data-[state=checked]:bg-black data-[state=checked]:border-black data-[state=checked]:text-white dark:data-[state=checked]:bg-white dark:data-[state=checked]:border-white dark:data-[state=checked]:text-black"
                    />
                    <span className="text-xs text-zinc-600 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-200 transition-colors">
                      Kirim sebagai <strong className="font-semibold text-zinc-800 dark:text-zinc-200">Anonymous</strong>{" "}
                      <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                        (hapus centang untuk mengisi namamu)
                      </span>
                    </span>
                  </label>
                </div>

                {/* Kritik */}
                <TextareaLine
                  id="kritik"
                  name="kritik"
                  label="KRITIK"
                  hint="Hal yang menurutmu masih kurang atau perlu segera diperbaiki."
                  rows={4}
                  maxLength={3000}
                  placeholder="Tuliskan kritikmu secara jujur dan membangun..."
                  value={kritik}
                  onChange={(e) => {
                    setKritik(e.target.value);
                    clearContentError();
                  }}
                />

                {/* Saran */}
                <TextareaLine
                  id="saran"
                  name="saran"
                  label="SARAN"
                  hint="Masukan atau rekomendasi agar kegiatan dan komunitas kita semakin baik."
                  rows={4}
                  maxLength={3000}
                  placeholder="Tuliskan saranmu di sini..."
                  value={saran}
                  onChange={(e) => {
                    setSaran(e.target.value);
                    clearContentError();
                  }}
                />

                {/* Ide */}
                <TextareaLine
                  id="ide"
                  name="ide"
                  label="IDE"
                  hint="Punya ide acara, topik diskusi, kolaborasi, atau fitur baru?"
                  rows={4}
                  maxLength={3000}
                  placeholder="Tuliskan idemu di sini..."
                  value={ide}
                  onChange={(e) => {
                    setIde(e.target.value);
                    clearContentError();
                  }}
                />

                {/* Submit Footer */}
                <div className="pt-6 flex items-center justify-end border-t border-zinc-200 dark:border-zinc-800">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full sm:w-auto px-8 py-3 bg-black dark:bg-white text-white dark:text-black hover:bg-[#bc151b] dark:hover:bg-[#bc151b] hover:text-white dark:hover:text-white font-bold text-[11px] uppercase tracking-widest rounded-none transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {isLoading ? (
                      <svg className="animate-spin h-3.5 w-3.5 text-current" fill="none" viewBox="0 0 24 24">
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                    ) : (
                      <>Kirim Feedback &rarr;</>
                    )}
                  </button>
                </div>
              </form>
            </>
          ) : (
            /* Success Screen */
            <div className="w-full flex-1 flex flex-col justify-between py-1 animate-fade-in text-zinc-900 dark:text-white">
              <div className="my-auto space-y-4 sm:space-y-5 py-6">
                <div>
                  <span className="inline-block px-2 py-0.5 text-[9px] sm:text-[10px] font-mono font-medium uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
                    Feedback Terkirim
                  </span>
                </div>

                <div className="space-y-1 sm:space-y-1.5">
                  <h2 className="text-xl sm:text-xl md:text-2xl font-serif italic tracking-tight leading-snug text-zinc-900 dark:text-white">
                    Terima Kasih, {submittedAsName === "Anonymous" ? "Teman Sepanggung" : submittedAsName}!
                  </h2>
                  <p className="font-sans font-black tracking-wide text-zinc-800 dark:text-zinc-200 text-xs sm:text-lg md:text-xl uppercase">
                    Masukanmu Sudah Kami Terima
                  </p>
                </div>

                <div className="space-y-3 max-w-lg pt-0.5">
                  <p className="text-xs sm:text-[13px] text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans">
                    Kritik, saran, dan ide yang kamu bagikan sangat berarti untuk perkembangan{" "}
                    <strong className="text-zinc-900 dark:text-white font-semibold">Panggung Kreator</strong> ke depannya.
                    Tim kami akan meninjau setiap masukan dengan saksama.
                  </p>
                </div>
              </div>

              <div className="pt-4 pb-2 w-full max-w-lg flex items-center shrink-0">
                <Link
                  href="/"
                  className="w-full sm:w-auto sm:min-w-[220px] px-8 h-12 rounded-none bg-black hover:bg-[#bc151b] dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-bold text-xs uppercase tracking-widest transition-colors duration-200 cursor-pointer inline-flex items-center justify-center select-none active:opacity-90"
                >
                  <span>Kembali ke Beranda</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Floating Action Button (FAB) Theme Switcher */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={theme === "dark" ? "Ganti ke Light Mode" : "Ganti ke Dark Mode"}
        title={theme === "dark" ? "Light Mode" : "Dark Mode"}
        className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50 h-11 w-11 rounded-full bg-black text-white hover:bg-[#bc151b] dark:bg-white dark:text-black dark:hover:bg-[#bc151b] dark:hover:text-white shadow-lg border border-zinc-200/20 dark:border-zinc-800/40 flex items-center justify-center transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bc151b] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0A0A0A]"
      >
        {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    </div>
  );
}
