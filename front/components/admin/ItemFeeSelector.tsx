"use client";

import React, { useId } from "react";
import { Receipt } from "lucide-react";
import {
  calculateDynamicFee,
  DEFAULT_PAYMENT_FEE_SETTINGS,
  formatFeeSummary,
  resolveEffectiveFeeConfig,
  type FeeCalculationType,
  type GlobalPaymentFeeSettings,
  type ItemFeeMode,
} from "@/lib/payments/fee-config";

export interface ItemFeeValue {
  fee_mode: ItemFeeMode;
  fee_type: FeeCalculationType;
  fee_value: string;
}

interface ItemFeeSelectorProps {
  value: ItemFeeValue;
  onChange: (next: ItemFeeValue) => void;
  globalSettings?: GlobalPaymentFeeSettings;
  samplePrice?: number;
  compact?: boolean;
  label?: string;
}

export default function ItemFeeSelector({
  value,
  onChange,
  globalSettings = DEFAULT_PAYMENT_FEE_SETTINGS,
  samplePrice = 0,
  compact = false,
  label = "Biaya Admin Transaksi (Fee)",
}: ItemFeeSelectorProps) {
  const radioName = useId();
  const globalEffective = resolveEffectiveFeeConfig(globalSettings, null);
  const globalSummary = formatFeeSummary(globalEffective);

  const isCustom = value.fee_mode === "custom";
  const preview = calculateDynamicFee(samplePrice, globalSettings, {
    fee_mode: value.fee_mode,
    fee_type: value.fee_type,
    fee_value: value.fee_value,
  });

  return (
    <div
      className={`rounded-xl border border-border-default/70 bg-bg-well/30 ${
        compact ? "p-3 space-y-2.5" : "p-4 sm:p-5 space-y-3.5"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-text-primary flex items-center gap-1.5">
          <Receipt size={13} className="text-text-secondary" />
          <span>{label}</span>
        </span>
        {samplePrice > 0 && (
          <span className="text-[10px] font-mono text-text-secondary">
            Estimasi fee:{" "}
            <strong className="text-text-primary">
              Rp {preview.feeAmount.toLocaleString("id-ID")}
            </strong>
          </span>
        )}
      </div>

      {/* Radio Choice: Global vs Custom */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <label
          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border cursor-pointer transition-all text-xs ${
            !isCustom
              ? "bg-bg-card border-text-primary text-text-primary font-semibold shadow-2xs"
              : "bg-bg-card/40 border-border-default text-text-secondary hover:border-text-secondary/60"
          }`}
        >
          <input
            type="radio"
            name={radioName}
            value="global"
            checked={!isCustom}
            onChange={() =>
              onChange({
                ...value,
                fee_mode: "global",
              })
            }
            className="accent-current cursor-pointer shrink-0"
          />
          <div className="min-w-0">
            <span className="block leading-tight">Ikut Global</span>
            <span className="text-[10px] font-mono text-text-muted block mt-0.5">
              Saat ini: {globalSummary}
            </span>
          </div>
        </label>

        <label
          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border cursor-pointer transition-all text-xs ${
            isCustom
              ? "bg-bg-card border-text-primary text-text-primary font-semibold shadow-2xs"
              : "bg-bg-card/40 border-border-default text-text-secondary hover:border-text-secondary/60"
          }`}
        >
          <input
            type="radio"
            name={radioName}
            value="custom"
            checked={isCustom}
            onChange={() =>
              onChange({
                ...value,
                fee_mode: "custom",
                fee_type: value.fee_type || "flat",
              })
            }
            className="accent-current cursor-pointer shrink-0"
          />
          <div className="min-w-0">
            <span className="block leading-tight">Buat Sendiri (Custom)</span>
            <span className="text-[10px] text-text-muted block mt-0.5">
              Atur nominal Rp atau persentase %
            </span>
          </div>
        </label>
      </div>

      {/* Custom Fee Controls */}
      {isCustom && (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-1">
          <div className="sm:col-span-5">
            <label className="text-[10px] text-text-muted block mb-1">
              Tipe Fee
            </label>
            <select
              value={value.fee_type}
              onChange={(e) =>
                onChange({
                  ...value,
                  fee_type: e.target.value === "percentage" ? "percentage" : "flat",
                })
              }
              className="w-full h-9 px-2.5 text-xs font-medium rounded-lg border border-border-default bg-bg-card text-text-primary focus:outline-none focus:border-text-primary"
            >
              <option value="flat">Nominal (Rp)</option>
              <option value="percentage">Persentase (%)</option>
            </select>
          </div>

          <div className="sm:col-span-7">
            <label className="text-[10px] text-text-muted block mb-1">
              {value.fee_type === "percentage"
                ? "Nilai Persentase (%)"
                : "Nominal Biaya Admin (Rp)"}
            </label>
            <div className="relative">
              {value.fee_type === "flat" && (
                <span className="absolute inset-y-0 left-2.5 flex items-center text-[11px] font-bold text-text-muted">
                  Rp
                </span>
              )}
              <input
                type="number"
                min={0}
                max={value.fee_type === "percentage" ? 100 : undefined}
                step={value.fee_type === "percentage" ? "0.1" : "100"}
                value={value.fee_value}
                onChange={(e) =>
                  onChange({
                    ...value,
                    fee_value: e.target.value,
                  })
                }
                placeholder={value.fee_type === "percentage" ? "0.7" : "1000"}
                className={`w-full h-9 text-xs font-mono font-bold rounded-lg border border-border-default bg-bg-card text-text-primary focus:outline-none focus:border-text-primary ${
                  value.fee_type === "flat" ? "pl-8 pr-3" : "pl-3 pr-8"
                }`}
              />
              {value.fee_type === "percentage" && (
                <span className="absolute inset-y-0 right-2.5 flex items-center text-[11px] font-bold text-text-muted">
                  %
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
