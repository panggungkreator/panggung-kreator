"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { checkPermission } from "@/lib/check-permission";
import { createClient } from "@/lib/supabase/server";
import { createEventInvoice, checkEventPayment } from "@/lib/payments/event-orders";
import { processMembershipFulfillment } from "@/lib/events/fulfillment";
import { issueOrderMagicToken, processConfirmationDelivery } from "@/lib/events/delivery";
import { getPaymentFeeSettingsAction } from "@/lib/actions/settings-actions";
import { calculateDynamicFee } from "@/lib/payments/fee-config";
import { ticketAmountFits } from "@/lib/events/workshop-details";

export async function reserveAndCheckoutEventOrderAction(input: {
  registrationId: string;
  requestKey?: string;
}) {
  const supabaseAdmin = createServiceRoleClient();
  const requestKey =
    input.requestKey?.trim() ||
    `req_${input.registrationId}_${crypto.randomBytes(6).toString("hex")}`;

  const { data: regRow, error: registrationError } = await supabaseAdmin
    .from("event_registrations")
    .select("ticket_type_id")
    .eq("id", input.registrationId)
    .maybeSingle();

  if (registrationError || !regRow?.ticket_type_id) {
    return { success: false, error: "Kategori tiket pendaftaran belum dapat diperiksa." };
  }
  const [{ data: ticketRow, error: ticketError }, globalFeeSettings] = await Promise.all([
    supabaseAdmin
      .from("event_ticket_types")
      .select("price, fee_mode, fee_type, fee_value")
      .eq("id", regRow.ticket_type_id)
      .maybeSingle(),
    getPaymentFeeSettingsAction(),
  ]);

  if (ticketError || !ticketRow) {
    return { success: false, error: "Kategori tiket tidak tersedia." };
  }
  const price = ticketRow.price;
  const { feeAmount } = calculateDynamicFee(price, globalFeeSettings, ticketRow);
  if (!ticketAmountFits(price, feeAmount)) {
    return { success: false, error: "Harga tiket beserta biaya admin berada di luar batas rupiah." };
  }

  const { data: rows, error: rpcErr } = await supabaseAdmin.rpc(
    "reserve_event_order",
    {
      p_registration_id: input.registrationId,
      p_request_key: requestKey,
      p_hold_minutes: 15,
      p_fee_amount: feeAmount,
    }
  );

  if (rpcErr || !rows || rows.length === 0) {
    console.error("[reserveAndCheckoutEventOrderAction]", rpcErr);
    return {
      success: false,
      error: rpcErr?.message || "Gagal mereservasi kursi. Kuota mungkin sudah habis.",
    };
  }

  const reserved = rows[0] as {
    order_id: string;
    order_reference: string;
    order_status: string;
    total_amount: number;
    expires_at: string | null;
    reused: boolean;
  };

  // Terbitkan magic token sekali pakai agar tamu dapat membuka halaman pesanan
  let magicToken: string | undefined;
  try {
    magicToken = await issueOrderMagicToken(reserved.order_id, input.registrationId);
  } catch (error) {
    console.error("[reserveAndCheckoutEventOrderAction] Gagal menyimpan tautan akses:", error);
  }

  if (reserved.order_status === "free" || reserved.total_amount === 0) {
    // Jalankan pemenuhan membership (jika enroll) & pengiriman konfirmasi email
    await Promise.all([
      processMembershipFulfillment(reserved.order_id).catch(() => {}),
      processConfirmationDelivery(reserved.order_id).catch((error) => {
        console.error("[reserveAndCheckoutEventOrderAction] Gagal mengirim email tiket:", error);
      }),
    ]);

    return {
      success: true,
      orderId: reserved.order_id,
      orderReference: reserved.order_reference,
      status: "free" as const,
      magicToken,
    };
  }

  const inv = await createEventInvoice(reserved.order_id);
  if (!inv.success) {
    return {
      success: true,
      orderId: reserved.order_id,
      orderReference: reserved.order_reference,
      status: "pending" as const,
      uncertain: inv.uncertain,
      warning: inv.error,
      magicToken,
    };
  }

  return {
    success: true,
    orderId: reserved.order_id,
    orderReference: reserved.order_reference,
    status: "pending" as const,
    paymentUrl: inv.paymentUrl,
    expiredAt: inv.expiredAt,
    magicToken,
  };
}

/**
 * Polling status pembayaran dari halaman pesanan publik.
 */
export async function pollEventOrderStatusAction(orderId: string) {
  if (!orderId) return { status: "not_found" as const };
  const { status, checkedProvider, reason } = await checkEventPayment(orderId, "polling");
  return { status, checkedProvider, reason };
}

/**
 * AC-03.6: Aksi pemulihan admin — cek ulang ke Mayar (bukan tombol paksa lunas).
 */
export async function adminRecheckEventOrderAction(
  orderId: string,
  eventId: string
) {
  const hasAccess = await checkPermission("acara", "edit");
  if (!hasAccess) {
    return { success: false, error: "Akses ditolak." };
  }

  const { data: order, error } = await createServiceRoleClient().from("event_orders")
    .select("id").eq("id", orderId).eq("event_id", eventId).maybeSingle();
  if (error || !order) return { success: false, error: "Pesanan tidak ditemukan pada acara ini." };
  const result = await checkEventPayment(orderId, "manual");
  revalidatePath(`/admin/acara/${eventId}`);
  revalidatePath(`/admin/workshop/${eventId}`);
  return { success: true, result };
}

/**
 * AC-03.6: Aksi pemulihan admin — jalankan ulang aktivasi membership yang gagal.
 */
export async function adminRetryMembershipFulfillmentAction(
  orderId: string,
  eventId: string
) {
  const hasAccess = await checkPermission("acara", "edit");
  if (!hasAccess) {
    return { success: false, error: "Akses ditolak." };
  }

  const res = await processMembershipFulfillment(orderId);
  revalidatePath(`/admin/acara/${eventId}`);
  revalidatePath(`/admin/workshop/${eventId}`);
  return {
    success: res.processed,
    error: res.error,
  };
}

/**
 * AC-03.6: Tandai refund dengan bukti referensi & alasan (tanpa mencabut membership lama secara diam-diam).
 */
export async function adminMarkEventOrderRefundedAction(input: {
  orderId: string;
  eventId: string;
  refundReference: string;
  refundAmount: number;
  revokeBundledMembership?: boolean;
}) {
  const hasAccess = await checkPermission("acara", "edit");
  if (!hasAccess) {
    return { success: false, error: "Akses ditolak." };
  }

  if (!input.refundReference?.trim()) {
    return { success: false, error: "Bukti / referensi pengembalian dana wajib diisi." };
  }

  const supabaseUser = await createClient();
  const {
    data: { user },
  } = await supabaseUser.auth.getUser();

  const supabaseAdmin = createServiceRoleClient();
  const nowIso = new Date().toISOString();

  const { data: order } = await supabaseAdmin
    .from("event_orders")
    .select("id, registration_id, total_amount, status")
    .eq("id", input.orderId)
    .maybeSingle();

  if (!order) {
    return { success: false, error: "Pesanan tidak ditemukan." };
  }

  await supabaseAdmin
    .from("event_orders")
    .update({
      status: "refunded",
      refund_reference: input.refundReference.trim(),
      refund_amount: Math.max(0, Math.round(input.refundAmount)),
      refunded_at: nowIso,
      updated_at: nowIso,
    })
    .eq("id", order.id);

  await supabaseAdmin
    .from("event_registrations")
    .update({ status: "cancelled", updated_at: nowIso })
    .eq("id", order.registration_id);

  await supabaseAdmin
    .from("event_entitlements")
    .update({
      status: "revoked",
      revoked_at: nowIso,
      reason: `Refund: ${input.refundReference.trim()}`,
      updated_at: nowIso,
    })
    .eq("order_id", order.id)
    .eq("entitlement_type", "ticket");

  if (input.revokeBundledMembership) {
    await supabaseAdmin
      .from("event_entitlements")
      .update({
        status: "revoked",
        revoked_at: nowIso,
        reason: `Refund bundel: ${input.refundReference.trim()}`,
        updated_at: nowIso,
      })
      .eq("order_id", order.id)
      .eq("entitlement_type", "membership");
  }

  if (user) {
    try {
      const { logAdminActivity } = await import("@/lib/actions/log-actions");
      await logAdminActivity({
        adminId: user.id,
        action: "UPDATE",
        module: "Acara",
        targetId: order.id,
        description: `Menandai refund pesanan acara (${input.refundReference.trim()}, Rp${input.refundAmount})`,
        oldData: { status: order.status },
        newData: {
          status: "refunded",
          refund_reference: input.refundReference.trim(),
          refund_amount: input.refundAmount,
          revoke_bundled_membership: Boolean(input.revokeBundledMembership),
        },
      });
    } catch {
      // ignore log error
    }
  }

  revalidatePath(`/admin/acara/${input.eventId}`);
  revalidatePath(`/admin/workshop/${input.eventId}`);
  return { success: true };
}
