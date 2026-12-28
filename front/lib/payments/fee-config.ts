export type FeeCalculationType = "flat" | "percentage";
export type ItemFeeMode = "global" | "custom";

export interface GlobalPaymentFeeSettings {
  mode: FeeCalculationType;
  flatAmount: string;
  percentage: string;
}

export interface ItemFeeOverride {
  fee_mode?: ItemFeeMode | string | null;
  fee_type?: FeeCalculationType | string | null;
  fee_value?: number | string | null;
}

export interface EffectiveFeeConfig {
  source: ItemFeeMode;
  type: FeeCalculationType;
  value: number;
}

export const DEFAULT_PAYMENT_FEE_SETTINGS: GlobalPaymentFeeSettings = {
  mode: "flat",
  flatAmount: "1000",
  percentage: "0.7",
};

function parseNonNegativeNumber(raw: unknown, fallback = 0): number {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.max(0, raw);
  }
  if (typeof raw === "string") {
    const normalized = raw.trim().replace(",", ".");
    const parsed = Number.parseFloat(normalized);
    if (Number.isFinite(parsed)) {
      return Math.max(0, parsed);
    }
  }
  return fallback;
}

export function normalizeItemFeeOverride(input?: ItemFeeOverride | null): {
  fee_mode: ItemFeeMode;
  fee_type: FeeCalculationType | null;
  fee_value: number | null;
} {
  if (!input || input.fee_mode !== "custom") {
    return {
      fee_mode: "global",
      fee_type: null,
      fee_value: null,
    };
  }

  const feeType: FeeCalculationType =
    input.fee_type === "percentage" ? "percentage" : "flat";
  const rawVal = parseNonNegativeNumber(input.fee_value, 0);
  const safeVal = feeType === "percentage" ? Math.min(100, rawVal) : Math.round(rawVal);

  return {
    fee_mode: "custom",
    fee_type: feeType,
    fee_value: safeVal,
  };
}

export function resolveEffectiveFeeConfig(
  globalSettings: GlobalPaymentFeeSettings = DEFAULT_PAYMENT_FEE_SETTINGS,
  itemOverride?: ItemFeeOverride | null,
): EffectiveFeeConfig {
  if (itemOverride?.fee_mode === "custom") {
    const type: FeeCalculationType =
      itemOverride.fee_type === "percentage" ? "percentage" : "flat";
    const rawValue = parseNonNegativeNumber(itemOverride.fee_value, 0);
    return {
      source: "custom",
      type,
      value: type === "percentage" ? Math.min(100, rawValue) : Math.round(rawValue),
    };
  }

  const globalType: FeeCalculationType =
    globalSettings.mode === "percentage" ? "percentage" : "flat";
  const rawGlobalValue =
    globalType === "percentage"
      ? parseNonNegativeNumber(globalSettings.percentage, 0)
      : parseNonNegativeNumber(globalSettings.flatAmount, 0);

  return {
    source: "global",
    type: globalType,
    value:
      globalType === "percentage"
        ? Math.min(100, rawGlobalValue)
        : Math.round(rawGlobalValue),
  };
}

export function calculateDynamicFee(
  subtotal: number,
  globalSettings: GlobalPaymentFeeSettings = DEFAULT_PAYMENT_FEE_SETTINGS,
  itemOverride?: ItemFeeOverride | null,
  options?: { allowCustomFlatOnZero?: boolean },
): { feeAmount: number; feeRate: number; config: EffectiveFeeConfig } {
  const cleanSubtotal = Math.max(0, Math.round(subtotal));
  const config = resolveEffectiveFeeConfig(globalSettings, itemOverride);

  const isCustomFlatOnZero =
    Boolean(options?.allowCustomFlatOnZero) &&
    cleanSubtotal === 0 &&
    config.source === "custom" &&
    config.type === "flat" &&
    config.value > 0;

  if ((cleanSubtotal <= 0 && !isCustomFlatOnZero) || config.value <= 0) {
    return {
      feeAmount: 0,
      feeRate: config.type === "percentage" ? config.value / 100 : 0,
      config,
    };
  }

  if (config.type === "percentage") {
    const feeAmount = Math.round((cleanSubtotal * config.value) / 100);
    return {
      feeAmount,
      feeRate: config.value / 100,
      config,
    };
  }

  return {
    feeAmount: Math.round(config.value),
    feeRate: 0,
    config,
  };
}

export function formatFeeSummary(config: EffectiveFeeConfig): string {
  if (config.type === "percentage") {
    const pct = Number.isInteger(config.value)
      ? String(config.value)
      : String(config.value).replace(".", ",");
    return `${pct}%`;
  }
  return `Rp ${Math.round(config.value).toLocaleString("id-ID")}`;
}
