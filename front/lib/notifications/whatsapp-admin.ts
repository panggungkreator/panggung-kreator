import "server-only";

import { DEFAULT_ADMIN_URL } from "@/lib/utils/url";

interface PaidWhatsAppNotification {
  orderId: string;
  memberName: string;
  packageName: string;
  finalAmount: number;
}

type NotificationResult =
  | { status: "queued"; messageId: string | null }
  | { status: "failed" | "not_configured"; messageId: null };

export async function notifyAdminGroupPaymentPaid(
  payload: PaidWhatsAppNotification,
): Promise<NotificationResult> {
  const token = process.env.FONNTE_TOKEN?.trim();
  const target = process.env.FONNTE_ADMIN_GROUP_ID?.trim();
  if (!token || !target || !/^\d+(?:-\d+)?@g\.us$/.test(target)) {
    return { status: "not_configured", messageId: null };
  }

  const detailUrl = new URL("/payment", process.env.NEXT_PUBLIC_ADMIN_URL || DEFAULT_ADMIN_URL);
  detailUrl.searchParams.set("order", payload.orderId);
  const amount = new Intl.NumberFormat("id-ID").format(payload.finalAmount);
  const memberName = payload.memberName.replace(/\s+/g, " ").trim();
  const packageName = payload.packageName.replace(/\s+/g, " ").trim();
  const message = [
    "*Pembayaran membership lunas*",
    `Member: ${memberName}`,
    `Order ID: ${payload.orderId}`,
    `Paket: ${packageName}`,
    `Total: Rp ${amount}`,
    detailUrl.href,
  ].join("\n");

  try {
    const response = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: { Authorization: token },
      body: new URLSearchParams({ target, message, countryCode: "0" }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      console.error("[payment-whatsapp] Fonnte HTTP status:", response.status);
      return { status: "failed", messageId: null };
    }

    const result: { status?: boolean; id?: string[] } | null = await response.json();
    if (result?.status !== true) {
      console.error("[payment-whatsapp] Fonnte did not accept the notification");
      return { status: "failed", messageId: null };
    }

    const messageId = Array.isArray(result.id) ? result.id[0] ?? null : null;
    return { status: "queued", messageId };
  } catch {
    console.error("[payment-whatsapp] Fonnte could not be reached or returned an invalid response");
    return { status: "failed", messageId: null };
  }
}
