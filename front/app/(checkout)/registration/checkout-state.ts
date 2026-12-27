export type CheckoutScreen = "restoring" | "registration" | "pending" | "expired" | "paid";

export interface PricingState {
  basePrice: number;
  discountAmount: number;
  subtotal: number;
  paymentFee: number;
  finalAmount: number;
  feeRate: number;
  provider: "mayar" | "manual";
  packageName?: string;
  voucherApplied?: boolean;
  voucherCode?: string | null;
}

export type QuoteState =
  | { kind: "loading" }
  | { kind: "ready"; pricing: PricingState }
  | { kind: "error"; message: string };

export interface ActiveOrderState {
  orderId: string;
  status: "pending" | "paid" | "expired";
  basePrice: number;
  discountAmount: number;
  paymentFee: number;
  finalAmount: number;
  uniqueCode?: number;
  paymentMethod?: string;
  qrString: string | null;
  link: string | null;
  expiredAt: string | null;
  packageName: string;
  createdAtMs: number;
  whatsappGroupUrl?: string | null;
}

export interface CheckoutPackage {
  id?: string;
  name?: string;
  price?: string | number | null;
  is_default?: boolean;
  benefits?: Array<{ text: string; isIncluded?: boolean }>;
}

export const ORDER_STORAGE_KEY = "pangkreas_checkout_order_id";
export const LEGACY_ORDER_STORAGE_KEY = "pangkreas_checkout_state";

const RUPIAH_FORMATTER = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRupiah(amount: number): string {
  const safeAmount = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  return RUPIAH_FORMATTER.format(safeAmount);
}

export function formatCountdown(msRemaining: number): string {
  if (!Number.isFinite(msRemaining) || msRemaining <= 0) return "00:00";
  const totalSeconds = Math.floor(msRemaining / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function resolveScreen(
  restoring: boolean,
  order: ActiveOrderState | null
): CheckoutScreen {
  if (restoring) return "restoring";
  return order?.status ?? "registration";
}

export interface RegistrationEntryDeps {
  getCheckoutEnabled: () => Promise<boolean>;
  getPackage: (id: string) => Promise<{ success: boolean; data?: CheckoutPackage | null }>;
  getPackages: () => Promise<{ success: boolean; data?: CheckoutPackage[] | null }>;
  getPricing: (
    packageId?: string
  ) => Promise<{ success: boolean; data?: PricingState; error?: string }>;
}

export type RegistrationEntryResult =
  | { kind: "not_found" }
  | { kind: "redirect_home" }
  | {
      kind: "ready";
      selectedPackage: CheckoutPackage;
      initialQuote: QuoteState;
      initialReferralParam: string | null;
    };

export async function resolveRegistrationEntry(
  searchParams: { packageId?: string; ref?: string; referral?: string },
  deps: RegistrationEntryDeps
): Promise<RegistrationEntryResult> {
  const isCheckoutEnabled = await deps.getCheckoutEnabled();
  if (!isCheckoutEnabled) {
    return { kind: "not_found" };
  }

  let selectedPackage: CheckoutPackage | null = null;
  const rawPackageId = typeof searchParams.packageId === "string" ? searchParams.packageId.trim() : "";

  if (rawPackageId) {
    const pkgRes = await deps.getPackage(rawPackageId);
    if (pkgRes.success && pkgRes.data) {
      selectedPackage = pkgRes.data;
    }
  }

  if (!selectedPackage) {
    const listRes = await deps.getPackages();
    if (listRes.success && Array.isArray(listRes.data) && listRes.data.length > 0) {
      selectedPackage = listRes.data.find((p) => p.is_default === true) ?? listRes.data[0];
    }
  }

  if (!selectedPackage) {
    return { kind: "redirect_home" };
  }

  const pricingRes = await deps.getPricing(selectedPackage.id);
  const initialQuote: QuoteState =
    pricingRes.success && pricingRes.data
      ? { kind: "ready", pricing: pricingRes.data }
      : {
          kind: "error",
          message: pricingRes.error || "Harga belum dapat dimuat.",
        };

  const rawRef =
    (typeof searchParams.ref === "string" && searchParams.ref.trim()) ||
    (typeof searchParams.referral === "string" && searchParams.referral.trim()) ||
    null;

  return {
    kind: "ready",
    selectedPackage,
    initialQuote,
    initialReferralParam: rawRef ? rawRef.toUpperCase() : null,
  };
}
