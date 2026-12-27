"use client";

import React from "react";
import {
  MessageCircle,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Info,
  Trash2,
} from "lucide-react";

interface WhatsAppGroupPanelProps {
  inviteUrl: string;
  envFallbackUrl: string | null;
  onChangeInviteUrl: (value: string) => void;
}

function isValidWhatsAppInviteUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.origin === "https://chat.whatsapp.com" &&
      /^\/[A-Za-z0-9]+\/?$/.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}

export default function WhatsAppGroupPanel({
  inviteUrl,
  envFallbackUrl,
  onChangeInviteUrl,
}: WhatsAppGroupPanelProps) {
  const trimmed = inviteUrl.trim();
  const isValid = isValidWhatsAppInviteUrl(trimmed);
  const hasInvalidInput = trimmed.length > 0 && !isValid;
  const activePreviewUrl = isValid ? trimmed : envFallbackUrl;

  return (
    <div className="space-y-6">
      <div className="bg-bg-card border border-border-default rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
        <div className="flex items-start justify-between gap-4 border-b border-border-default/60 pb-5">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-600 dark:text-emerald-400">
              <MessageCircle size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-text-primary">
                Link Grup WhatsApp Member
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Tautan undangan grup resmi yang ditampilkan & diarahkan otomatis kepada member setelah pembayaran berhasil.
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
              activePreviewUrl
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
            }`}
          >
            {activePreviewUrl ? "Aktif" : "Belum Diatur"}
          </span>
        </div>

        {/* INPUT LINK GRUP */}
        <div className="space-y-2.5">
          <label className="block text-xs font-bold text-text-primary">
            URL Undangan Grup WhatsApp
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={inviteUrl}
              onChange={(e) => onChangeInviteUrl(e.target.value)}
              placeholder="https://chat.whatsapp.com/AbCdEf123456"
              className={`flex-1 bg-bg-well border rounded-xl py-2.5 px-3.5 text-xs font-mono font-semibold text-text-primary focus:outline-none transition-all ${
                hasInvalidInput
                  ? "border-red-500 focus:border-red-500"
                  : "border-border-default focus:border-text-primary"
              }`}
            />
            {trimmed.length > 0 && (
              <button
                type="button"
                onClick={() => onChangeInviteUrl("")}
                className="px-3.5 py-2.5 rounded-xl border border-border-default hover:bg-bg-well text-xs font-bold text-text-secondary hover:text-red-500 flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                title="Kosongkan link grup"
              >
                <Trash2 size={14} />
                <span>Hapus</span>
              </button>
            )}
          </div>

          {hasInvalidInput ? (
            <div className="flex items-start gap-2 text-xs text-red-600 dark:text-red-400">
              <AlertTriangle size={14} className="shrink-0 mt-0.5" />
              <span className="text-[11px]">
                Format tidak valid. Link harus diawali{" "}
                <code className="font-mono font-bold">https://chat.whatsapp.com/</code> diikuti kode grup (huruf & angka).
              </span>
            </div>
          ) : isValid ? (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-300">
              <span className="flex items-center gap-2 font-medium text-[11px]">
                <CheckCircle2 size={14} className="shrink-0" />
                Format link valid dan siap dipakai.
              </span>
              <a
                href={trimmed}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[11px] font-bold underline hover:opacity-80"
              >
                <span>Tes Buka Link</span>
                <ExternalLink size={12} />
              </a>
            </div>
          ) : envFallbackUrl ? (
            <div className="p-3 rounded-xl bg-bg-well/60 border border-border-default text-[11px] text-text-secondary">
              Input di database masih kosong — saat ini sistem menggunakan link cadangan dari environment server:{" "}
              <code className="font-mono font-bold text-text-primary">{envFallbackUrl}</code>.
            </div>
          ) : (
            <p className="text-[11px] text-text-secondary">
              Kosongkan jika ingin menonaktifkan sementara tombol & pengalihan otomatis ke grup WhatsApp.
            </p>
          )}
        </div>

        {/* CARA MENDAPATKAN & PENGGUNAAN */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-bg-well/40 border border-border-default rounded-xl space-y-2 text-xs">
            <h3 className="font-bold text-text-primary flex items-center gap-1.5">
              <Info size={14} className="text-blue-500" />
              Di Mana Link Ini Digunakan?
            </h3>
            <ul className="list-disc list-inside space-y-1 text-[11px] text-text-secondary leading-relaxed">
              <li>Pengalihan otomatis (3 detik) & tombol di layar <strong>Pembayaran Berhasil</strong>.</li>
              <li>Tombol <strong>Gabung Grup WhatsApp</strong> di email kredensial member.</li>
              <li>Kartu akses grup member di halaman <strong>Profil Saya</strong> & tiket bundel kelas.</li>
              <li>Pesan WA otomatis ke nomor terdaftar (jika penyedia WA aktif).</li>
            </ul>
          </div>

          <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl space-y-2 text-xs text-blue-600 dark:text-blue-400">
            <h3 className="font-bold">Cara Mengambil Link dari WhatsApp</h3>
            <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed text-blue-600/90 dark:text-blue-400/90">
              <li>Buka Grup WA Member (harus posisi <strong>Admin Grup</strong>).</li>
              <li>Ketuk <strong>Nama Grup</strong> di bagian atas.</li>
              <li>Pilih <strong>Undang via tautan</strong> (<em>Invite via link</em>).</li>
              <li>Klik <strong>Salin tautan</strong> lalu tempel di kolom di atas & simpan.</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
