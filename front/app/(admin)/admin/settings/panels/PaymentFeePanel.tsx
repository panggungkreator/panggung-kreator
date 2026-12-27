"use client";

import React from "react";
import { Receipt, Info, Percent, DollarSign, Sparkles } from "lucide-react";
import {
  calculateDynamicFee,
  type GlobalPaymentFeeSettings,
} from "@/lib/payments/fee-config";

interface PaymentFeePanelProps {
  value: GlobalPaymentFeeSettings;
  onChange: (value: GlobalPaymentFeeSettings) => void;
}

export default function PaymentFeePanel({ value, onChange }: PaymentFeePanelProps) {
  const sampleSubtotal = 100000;
  const { feeAmount: sampleFee } = calculateDynamicFee(sampleSubtotal, value);
  const sampleTotal = sampleSubtotal + sampleFee;

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <div className="space-y-6">
      <div className="bg-bg-card border border-border-default rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
        <div className="flex items-start justify-between gap-4 border-b border-border-default/60 pb-5">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-bg-well border border-border-default rounded-xl text-text-primary">
              <Receipt size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-text-primary">
                Pengaturan Global Biaya Admin (Payment Fee)
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Menentukan biaya layanan default untuk semua transaksi (Membership, Workshop, Acara, dll.) yang memilih mode <strong>Ikut Global</strong>.
              </p>
            </div>
          </div>
        </div>

        {/* MODE SELECTION */}
        <div className="space-y-3">
          <label className="block text-xs font-bold text-text-primary uppercase tracking-wider">
            Mode Perhitungan Biaya Admin Global
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onChange({ ...value, mode: "flat" })}
              className={`p-4 rounded-xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                value.mode === "flat"
                  ? "bg-bg-card border-text-primary shadow-xs ring-1 ring-text-primary"
                  : "bg-bg-well/50 border-border-default hover:border-text-secondary text-text-secondary"
              }`}
            >
              <div
                className={`p-2 rounded-lg ${
                  value.mode === "flat"
                    ? "bg-text-primary text-bg-card"
                    : "bg-bg-well text-text-secondary"
                }`}
              >
                <DollarSign size={16} />
              </div>
              <div>
                <span className="text-xs font-bold text-text-primary block">
                  Nominal Langsung (Flat Rp)
                </span>
                <span className="text-[11px] text-text-secondary block mt-0.5">
                  Biaya admin berupa nominal Rupiah tetap per transaksi (mis. Rp 1.000).
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onChange({ ...value, mode: "percentage" })}
              className={`p-4 rounded-xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                value.mode === "percentage"
                  ? "bg-bg-card border-text-primary shadow-xs ring-1 ring-text-primary"
                  : "bg-bg-well/50 border-border-default hover:border-text-secondary text-text-secondary"
              }`}
            >
              <div
                className={`p-2 rounded-lg ${
                  value.mode === "percentage"
                    ? "bg-text-primary text-bg-card"
                    : "bg-bg-well text-text-secondary"
                }`}
              >
                <Percent size={16} />
              </div>
              <div>
                <span className="text-xs font-bold text-text-primary block">
                  Persentase (%)
                </span>
                <span className="text-[11px] text-text-secondary block mt-0.5">
                  Biaya admin dihitung dari persentase subtotal transaksi (mis. 0,7% QRIS).
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* CONDITIONAL INPUT FIELDS */}
        {value.mode === "flat" ? (
          <div className="space-y-2 animate-fade-in">
            <label className="block text-xs font-bold text-text-primary">
              Nominal Biaya Admin Global (Rp)
            </label>
            <div className="relative max-w-md">
              <span className="absolute inset-y-0 left-3 flex items-center text-xs font-bold text-text-muted">
                Rp
              </span>
              <input
                type="number"
                min="0"
                step="100"
                value={value.flatAmount}
                onChange={(e) => onChange({ ...value, flatAmount: e.target.value })}
                placeholder="1000"
                className="w-full bg-bg-well border border-border-default rounded-xl py-2.5 pl-10 pr-4 text-xs font-bold text-text-primary focus:outline-none focus:border-text-primary"
              />
            </div>
            <p className="text-[11px] text-text-secondary">
              Isi <strong>0</strong> jika ingin meniadakan biaya admin secara global. Transaksi gratis (subtotal Rp 0) tidak pernah dikenakan biaya admin.
            </p>
          </div>
        ) : (
          <div className="space-y-2 animate-fade-in">
            <label className="block text-xs font-bold text-text-primary">
              Persentase Biaya Admin Global (%)
            </label>
            <div className="relative max-w-md">
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={value.percentage}
                onChange={(e) => onChange({ ...value, percentage: e.target.value })}
                placeholder="0.7"
                className="w-full bg-bg-well border border-border-default rounded-xl py-2.5 pl-4 pr-10 text-xs font-bold text-text-primary focus:outline-none focus:border-text-primary"
              />
              <span className="absolute inset-y-0 right-3 flex items-center text-xs font-bold text-text-muted">
                %
              </span>
            </div>
            <p className="text-[11px] text-text-secondary">
              Dihitung dari subtotal setelah diskon voucher dan dibulatkan ke Rupiah terdekat.
            </p>
          </div>
        )}

        {/* LIVE CALCULATION PREVIEW */}
        <div className="p-4 bg-bg-well/40 border border-border-default rounded-xl space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-text-primary flex items-center gap-1.5">
              <Sparkles size={14} className="text-amber-500" />
              Preview Simulasi Transaksi
            </span>
            <span className="text-[10px] font-mono text-text-secondary">
              Subtotal {formatCurrency(sampleSubtotal)}
            </span>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-border-default/60 text-xs">
            <span className="text-text-secondary">Biaya Admin:</span>
            <span className="font-bold text-text-primary font-mono">
              + {formatCurrency(sampleFee)}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-text-secondary">Total Dibayar Pembeli:</span>
            <span className="text-sm font-extrabold text-emerald-600 font-mono">
              {formatCurrency(sampleTotal)}
            </span>
          </div>
        </div>

        {/* HIERARCHY INFORMATION */}
        <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl text-xs text-blue-600 dark:text-blue-400 space-y-2">
          <div className="flex items-center gap-2 font-bold">
            <Info size={16} />
            <span>Hierarki Prioritas Biaya Admin</span>
          </div>
          <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed text-blue-600/90 dark:text-blue-400/90">
            <li>
              <strong>Buat Sendiri (Custom)</strong> pada paket membership atau kategori tiket acara/workshop akan selalu diprioritaskan.
            </li>
            <li>
              <strong>Ikut Global</strong> menggunakan pengaturan biaya admin global di halaman ini.
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
