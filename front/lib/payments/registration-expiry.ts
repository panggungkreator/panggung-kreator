export const REGISTRATION_EXPIRY_MS = 60 * 60 * 1000;

export function isTxPastExpiry(
  tx: { status?: string | null; expired_at?: string | null; created_at?: string | null },
  nowMs = Date.now(),
): boolean {
  return (
    tx.status === "expired" ||
    Date.parse(tx.expired_at ?? "") <= nowMs ||
    Date.parse(tx.created_at ?? "") + REGISTRATION_EXPIRY_MS <= nowMs
  );
}
