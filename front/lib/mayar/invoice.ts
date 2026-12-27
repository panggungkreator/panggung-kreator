import "server-only";

import { mayarFetch } from "./client";
import {
  parsePaymentDetail,
  type NormalizedQrisPaymentDetail,
} from "./payment-detail";

export interface CreateQrisInvoiceInput {
  orderId: string;
  name: string;
  email: string;
  mobile: string;
  amount: number;
  description: string;
  itemDescription: string;
  expiredAt: Date;
}

export interface CreateQrisInvoiceResult {
  invoiceId: string;
  transactionId: string;
  link: string;
  expiredAt: string;
  paymentDetail: NormalizedQrisPaymentDetail | null;
}

interface MayarCreateInvoiceResponse {
  id: string;
  transactionId: string;
  link: string;
  expiredAt?: number | string;
  paymentDetail?: unknown;
  extraData?: Record<string, unknown>;
}

export interface MayarTransactionDetail {
  id: string;
  status: string;
  amount: number;
  extraData: Record<string, unknown> | null;
  createdAt?: number;
  updatedAt?: number;
  expirationDate?: number;
  invoiceCode?: string;
  paymentMethod?: string;
  customer?: {
    id?: string;
    email?: string;
    name?: string;
    mobile?: string;
  };
}

/**
 * Normalizes Indonesian WhatsApp numbers to local 08... digits format expected by Mayar.
 */
export function normalizeMayarMobile(raw: string): string {
  let digits = (raw || "").replace(/\D/g, "");
  if (digits.startsWith("62")) {
    digits = "0" + digits.slice(2);
  } else if (digits.length > 0 && !digits.startsWith("0")) {
    digits = "0" + digits;
  }
  return digits || "08000000000";
}

/**
 * Formats customer name sent to Mayar by appending the normalized WhatsApp number
 * so Mayar's "pembayaran diterima" admin email displays the member's WA number.
 */
export function formatMayarCustomerName(name: string, rawMobile: string): string {
  const cleanName = (name || "").replace(/\s+/g, " ").trim() || "Pelanggan";
  const digits = (rawMobile || "").replace(/\D/g, "");
  if (!digits) return cleanName;

  const normalizedMobile = normalizeMayarMobile(rawMobile);
  if (normalizedMobile === "08000000000") return cleanName;
  if (cleanName.includes(normalizedMobile)) return cleanName;

  return `${cleanName} (${normalizedMobile})`;
}

function resolveEarlierExpiryIso(
  invoiceExpiryMsOrIso: number | string | undefined,
  fallbackDate: Date,
  channelExpiryIso?: string,
): string {
  const candidates: number[] = [];

  if (typeof invoiceExpiryMsOrIso === "number" && Number.isFinite(invoiceExpiryMsOrIso)) {
    candidates.push(invoiceExpiryMsOrIso);
  } else if (typeof invoiceExpiryMsOrIso === "string") {
    const parsed = Date.parse(invoiceExpiryMsOrIso);
    if (!Number.isNaN(parsed)) candidates.push(parsed);
  }

  if (channelExpiryIso) {
    const parsed = Date.parse(channelExpiryIso);
    if (!Number.isNaN(parsed)) candidates.push(parsed);
  }

  if (candidates.length === 0) {
    return fallbackDate.toISOString();
  }

  return new Date(Math.min(...candidates)).toISOString();
}

/**
 * Creates a Mayar V2 invoice locked strictly to `paymentMethod: "qris"`.
 * Never uses `POST /qr-codes/create` because that endpoint lacks transactionId & extraData.
 */
export async function createQrisInvoice(
  input: CreateQrisInvoiceInput,
): Promise<CreateQrisInvoiceResult> {
  const normalizedMobile = normalizeMayarMobile(input.mobile);
  const data = await mayarFetch<MayarCreateInvoiceResponse>("/invoices/create", {
    method: "POST",
    body: JSON.stringify({
      name: formatMayarCustomerName(input.name, input.mobile),
      email: input.email.trim().toLowerCase(),
      mobile: normalizedMobile,
      description: input.description,
      expiredAt: input.expiredAt.toISOString(),
      paymentMethod: "qris",
      items: [
        {
          quantity: 1,
          rate: Math.round(input.amount),
          description: input.itemDescription,
        },
      ],
      extraData: {
        orderId: input.orderId,
      },
    }),
  });

  const normalizedDetail = parsePaymentDetail(data.paymentDetail);
  const effectiveExpiredAt = resolveEarlierExpiryIso(
    data.expiredAt,
    input.expiredAt,
    normalizedDetail?.expiresAt,
  );

  return {
    invoiceId: data.id,
    transactionId: data.transactionId,
    link: data.link,
    expiredAt: effectiveExpiredAt,
    paymentDetail: normalizedDetail,
  };
}

/**
 * Fetches authoritative transaction status from Mayar V2 (`GET /transactions/{id}`).
 * This is the only valid proof of payment (TR-21).
 */
export async function getTransaction(
  transactionId: string,
): Promise<MayarTransactionDetail> {
  const safeId = encodeURIComponent(transactionId.trim());
  const data = await mayarFetch<
    Omit<MayarTransactionDetail, "extraData"> & { extraData?: unknown }
  >(`/transactions/${safeId}`, {
    method: "GET",
  });

  let extraData = data.extraData;
  if (typeof extraData === "string") {
    try {
      extraData = JSON.parse(extraData) as unknown;
    } catch {
      extraData = null;
    }
  }

  return {
    ...data,
    extraData:
      extraData && typeof extraData === "object" && !Array.isArray(extraData)
        ? (extraData as Record<string, unknown>)
        : null,
  };
}
