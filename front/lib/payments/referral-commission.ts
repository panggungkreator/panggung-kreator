import type { ReferralCommissionSettings } from "@/lib/actions/settings-actions";

export function calculateReferralCommission(
  settings: ReferralCommissionSettings,
  amounts: { gross: number; discount: number; final: number; fee: number },
  codeReward = 0,
): number {
  if (Number.isFinite(codeReward) && codeReward > 0) return Math.round(codeReward);

  if (settings.mode === "flat") {
    return Number.parseInt(settings.flatAmount.replace(/\D/g, ""), 10) || 0;
  }

  // Older transactions may only have the total and fee.
  const subtotal = amounts.gross > 0
    ? amounts.gross - amounts.discount
    : amounts.final - amounts.fee;
  const percentage = Number(settings.percentage);
  const rate = Number.isFinite(percentage) ? Math.max(0, Math.min(100, percentage)) : 0;
  return Math.round((Math.max(0, subtotal) * rate) / 100);
}
