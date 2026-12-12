import "server-only";

export interface NormalizedQrisPaymentDetail {
  type: "QR_CODE";
  qrString: string;
  expiresAt?: string;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function asIsoDateString(value: unknown): string | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
  }
  if (typeof value === "string" && value.trim()) {
    const d = new Date(value.trim());
    return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
  }
  return undefined;
}

/**
 * Normalizes Mayar `paymentDetail` (or already-normalized DB jsonb) for QRIS only.
 * Never throws; returns `null` for any unrecognized or invalid shape so UI can fall back to `link`.
 */
export function parsePaymentDetail(
  value: unknown,
): NormalizedQrisPaymentDetail | null {
  const detail = asRecord(value);
  if (!detail) return null;

  const rawType = asNonEmptyString(detail.type)?.toUpperCase();
  if (rawType !== "QR_CODE") {
    return null;
  }

  // Support reading back our own already-normalized object from DB
  const directQrString = asNonEmptyString(detail.qrString);
  if (directQrString) {
    const expiresAt = asIsoDateString(detail.expiresAt);
    return expiresAt
      ? { type: "QR_CODE", qrString: directQrString, expiresAt }
      : { type: "QR_CODE", qrString: directQrString };
  }

  // Parse raw provider shape: qr_code.channel_properties.qr_string
  const qrCode = asRecord(detail.qr_code);
  const channelProps = asRecord(qrCode?.channel_properties);
  const qrString = asNonEmptyString(channelProps?.qr_string);

  if (!qrString) {
    return null;
  }

  const expiresAt = asIsoDateString(channelProps?.expires_at);
  return expiresAt
    ? { type: "QR_CODE", qrString, expiresAt }
    : { type: "QR_CODE", qrString };
}
