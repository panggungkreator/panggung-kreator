"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Eye, EyeOff, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { signInWithPasswordAction } from "@/lib/actions/auth-actions";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";

interface MemberLoginModalProps {
  open: boolean;
  onClose: () => void;
  onLoginSuccess: () => void;
  redirectTo: string;
}

export function MemberLoginModal({
  open,
  onClose,
  onLoginSuccess,
  redirectTo,
}: MemberLoginModalProps) {
  const [rendered, setRendered] = useState(false);
  const [visible, setVisible] = useState(false);

  const [emailOrUsername, setEmailOrUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setRendered(true);
      setVisible(false);
      setError("");
      setIsLoading(false);
      setIsGoogleLoading(false);
    } else {
      setVisible(false);
      setIsLoading(false);
      setIsGoogleLoading(false);
      const timer = setTimeout(() => setRendered(false), 260);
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
      if (e.key === "Escape") {
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [rendered, onClose]);

  if (!rendered || typeof document === "undefined") return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || isGoogleLoading) return;

    setError("");
    setIsLoading(true);

    try {
      const result = await signInWithPasswordAction(emailOrUsername, password);
      if (result.success) {
        toast.success("Berhasil masuk sebagai member!");
        setIsLoading(false);
        onLoginSuccess();
      } else {
        setError(result.error || "Email/username atau kata sandi tidak valid.");
        setIsLoading(false);
      }
    } catch {
      setError("Gagal terhubung ke server. Silakan coba lagi.");
      setIsLoading(false);
    }
  };

  return createPortal(
    <div
      className={`fixed inset-0 z-[999] flex items-end justify-center sm:items-center sm:p-4 transition-opacity duration-200 ${
        visible ? "bg-black/60 backdrop-blur-[2px] opacity-100" : "bg-black/0 opacity-0"
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-login-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-zinc-200 bg-[#F9F9F9] p-6 sm:p-8 text-[#0A0A0A] shadow-2xl dark:border-zinc-800 dark:bg-[#121212] dark:text-white transition-all duration-250 ease-out will-change-transform ${
          visible
            ? "translate-y-0 sm:scale-100 opacity-100"
            : "translate-y-8 sm:translate-y-3 sm:scale-95 opacity-0"
        }`}
      >
        {/* Mobile drag handle */}
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700 sm:hidden" />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup modal masuk"
          className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-zinc-200/80 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white cursor-pointer"
        >
          <X size={18} aria-hidden="true" />
        </button>

        {/* Heading (mengikuti gaya halaman /login) */}
        <h2
          id="member-login-modal-title"
          className="text-3xl font-serif italic tracking-tight leading-tight text-[#0A0A0A] dark:text-white"
        >
          One Stage, <br />
          <span className="not-italic font-sans font-black tracking-wide text-zinc-800 dark:text-zinc-200 uppercase">
            One Progress
          </span>
        </h2>

        {error && (
          <div className="mt-4 p-3 bg-red-50 dark:bg-red-950/20 border-l-4 border-[#bc151b] text-xs text-[#bc151b] dark:text-red-400 flex items-start gap-2">
            <div className="flex-1">
              <span className="font-bold block uppercase tracking-wider text-[10px] mb-0.5">
                Gagal Masuk
              </span>
              {error}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="modal-login-identifier"
              className="text-[10px] font-bold tracking-wider text-zinc-500 dark:text-zinc-400 uppercase block mb-1"
            >
              EMAIL ATAU USERNAME
            </label>
            <input
              id="modal-login-identifier"
              type="text"
              autoComplete="username"
              value={emailOrUsername}
              onChange={(e) => setEmailOrUsername(e.target.value)}
              placeholder="name@domain.com atau username"
              className="w-full bg-transparent border-b border-zinc-300 dark:border-zinc-700 py-2 text-sm rounded-none focus:outline-none focus:border-black dark:focus:border-white transition-colors placeholder-zinc-400 dark:placeholder-zinc-600 text-[#0A0A0A] dark:text-white"
              required
            />
          </div>

          <div>
            <label
              htmlFor="modal-login-password"
              className="text-[10px] font-bold tracking-wider text-zinc-500 dark:text-zinc-400 uppercase block mb-1"
            >
              KATA SANDI
            </label>
            <div className="relative">
              <input
                id="modal-login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-transparent border-b border-zinc-300 dark:border-zinc-700 py-2 pr-8 text-sm rounded-none focus:outline-none focus:border-black dark:focus:border-white transition-colors placeholder-zinc-400 dark:placeholder-zinc-600 text-[#0A0A0A] dark:text-white"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-0 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                title={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-semibold tracking-wide uppercase text-zinc-500 dark:text-zinc-400">
            <Link
              href="/forgot-password"
              className="hover:text-black dark:hover:text-white transition-colors"
            >
              Lupa kata sandi?
            </Link>
          </div>

          <button
            type="submit"
            disabled={isLoading || isGoogleLoading}
            className="w-full px-6 py-3.5 bg-black dark:bg-white text-white dark:text-black hover:bg-[#bc151b] dark:hover:bg-[#bc151b] dark:hover:text-white font-bold text-xs uppercase tracking-wider rounded-none transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? (
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
            ) : (
              <>MASUK &rarr;</>
            )}
          </button>
        </form>

        {/* Divider ATAU */}
        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-zinc-200 dark:border-zinc-800" />
          </div>
          <div className="relative flex justify-center text-[11px] font-semibold uppercase tracking-wider">
            <span className="bg-[#F9F9F9] px-3 text-zinc-400 dark:bg-[#121212] dark:text-zinc-500">
              Atau
            </span>
          </div>
        </div>

        {/* Google Sign In (Continue as ... / Login with Google) */}
        <div className="flex justify-center">
          <GoogleSignInButton
            redirectTo={redirectTo}
            disableOneTap={true}
            onLoadingChange={setIsGoogleLoading}
            onSuccess={() => {
              setIsGoogleLoading(false);
              toast.success("Berhasil masuk sebagai member!");
              onLoginSuccess();
            }}
            onError={(errMsg) => {
              setIsGoogleLoading(false);
              setError(errMsg);
            }}
            className="w-full"
          />
        </div>
      </div>
    </div>,
    document.body
  );
}
