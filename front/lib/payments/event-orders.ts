import "server-only";

import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { createQrisInvoice, getTransaction } from "@/lib/mayar/invoice";
import { processMembershipFulfillment } from "@/lib/events/fulfillment";
import { processConfirmationDelivery } from "@/lib/events/delivery";

export interface EventInvoiceResult {
  success: boolean;
  attemptId?: string;
  invoiceId?: string;
  transactionId?: string;
  paymentUrl?: string;
  expiredAt?: string;
  uncertain?: boolean;
  error?: string;
}

export interface EventPaymentCheckResult {
  status:
    | "paid"
    | "free"
    | "pending"
    | "expired"
    | "cancelled"
    | "refunded"
    | "review"
    | "failed"
    | "not_found";
  checkedProvider: boolean;
  reason?: string;
  delivery?: Awaited<ReturnType<typeof processConfirmationDelivery>>;
}

async function deliverConfirmedTicket(orderId: string) {
  try {
    return await processConfirmationDelivery(orderId);
  } catch (error) {
    console.error("[checkEventPayment] Pengiriman tiket gagal:", error);
    return { sent: false, error: "Pengiriman email tiket belum dapat diproses." };
  }
}

/**
 * AC-03.3: Membuat invoice QRIS Mayar untuk pesanan acara (`EVT-...`).
 * Mencatat `event_payment_attempts` sebelum request ke Mayar.
 * Jika ada upaya `uncertain` sebelumnya, mengembalikan status rekonsiliasi agar tidak membuat invoice ganda.
 */
export async function createEventInvoice(
  orderId: string
): Promise<EventInvoiceResult> {
  const supabaseAdmin = createServiceRoleClient();

  const { data: order } = await supabaseAdmin
    .from("event_orders")
    .select(
      "id, order_reference, total_amount, status, expires_at, registration_id, event_id, ticket_type_id"
    )
    .eq("id", orderId)
    .maybeSingle();

  if (!order) {
    return { success: false, error: "Pesanan tidak ditemukan." };
  }
  if (order.status === "free" || order.total_amount === 0) {
    return { success: false, error: "Pesanan gratis tidak memerlukan invoice." };
  }
  if (order.status !== "pending") {
    return {
      success: false,
      error: `Pesanan berstatus ${order.status}, tidak dapat membuat invoice baru.`,
    };
  }

  // Cek apakah sudah ada upaya pending/uncertain yang masih aktif
  const { data: existingAttempts } = await supabaseAdmin
    .from("event_payment_attempts")
    .select("id, mayar_invoice_id, mayar_transaction_id, payment_url, status")
    .eq("order_id", orderId)
    .in("status", ["pending", "uncertain"])
    .order("created_at", { ascending: false })
    .limit(1);

  const activeAttempt = existingAttempts?.[0];
  if (activeAttempt?.status === "pending" && activeAttempt.payment_url) {
    return {
      success: true,
      attemptId: activeAttempt.id,
      invoiceId: activeAttempt.mayar_invoice_id || undefined,
      transactionId: activeAttempt.mayar_transaction_id || undefined,
      paymentUrl: activeAttempt.payment_url,
      expiredAt: order.expires_at || undefined,
    };
  }
  if (activeAttempt?.status === "uncertain") {
    return {
      success: false,
      uncertain: true,
      error:
        "Permintaan pembayaran sebelumnya sedang direkonsiliasi. Mohon tunggu sebentar atau klik cek status.",
    };
  }

  const [{ data: reg }, { data: ev }, { data: ticket }] = await Promise.all([
    supabaseAdmin
      .from("event_registrations")
      .select("full_name, email_normalized, whatsapp_normalized")
      .eq("id", order.registration_id)
      .maybeSingle(),
    supabaseAdmin
      .from("events")
      .select("title")
      .eq("id", order.event_id)
      .maybeSingle(),
    supabaseAdmin
      .from("event_ticket_types")
      .select("name")
      .eq("id", order.ticket_type_id)
      .maybeSingle(),
  ]);

  if (!reg || !ev) {
    return { success: false, error: "Data pendaftaran atau acara tidak lengkap." };
  }

  // Catat upaya pembayaran SEBELUM memanggil API eksternal
  const { data: attempt, error: attemptErr } = await supabaseAdmin
    .from("event_payment_attempts")
    .insert([
      {
        order_id: order.id,
        provider: "mayar",
        amount: order.total_amount,
        status: "initiated",
      },
    ])
    .select("id")
    .single();

  if (attemptErr || !attempt) {
    console.error("[createEventInvoice] Gagal mencatat attempt:", attemptErr);
    return { success: false, error: "Gagal menginisiasi pembayaran." };
  }

  const expiredAt = order.expires_at
    ? new Date(order.expires_at)
    : new Date(Date.now() + 15 * 60_000);

  try {
    const invoice = await createQrisInvoice({
      orderId: order.order_reference,
      name: reg.full_name,
      email: reg.email_normalized,
      mobile: reg.whatsapp_normalized,
      amount: order.total_amount,
      description: `Tiket ${ev.title} (${order.order_reference})`,
      itemDescription: `${ev.title} — ${ticket?.name || "Tiket"}`,
      expiredAt,
    });

    await supabaseAdmin
      .from("event_payment_attempts")
      .update({
        mayar_invoice_id: invoice.invoiceId,
        mayar_transaction_id: invoice.transactionId,
        payment_url: invoice.link,
        qris_payload: invoice.paymentDetail,
        status: "pending",
        updated_at: new Date().toISOString(),
      })
      .eq("id", attempt.id);

    // Selaraskan expires_at order bila vendor mengembalikan waktu kedaluwarsa lebih awal
    if (invoice.expiredAt) {
      await supabaseAdmin
        .from("event_orders")
        .update({ expires_at: invoice.expiredAt, updated_at: new Date().toISOString() })
        .eq("id", order.id)
        .eq("status", "pending");
    }

    return {
      success: true,
      attemptId: attempt.id,
      invoiceId: invoice.invoiceId,
      transactionId: invoice.transactionId,
      paymentUrl: invoice.link,
      expiredAt: invoice.expiredAt,
    };
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message.slice(0, 240) : "Gagal menghubungi Mayar";
    console.error("[createEventInvoice] Mayar error:", msg);

    // Timeout / hasil belum jelas masuk rekonsiliasi
    await supabaseAdmin
      .from("event_payment_attempts")
      .update({
        status: "uncertain",
        error_message: msg,
        updated_at: new Date().toISOString(),
      })
      .eq("id", attempt.id);

    await supabaseAdmin.from("event_jobs").upsert(
      {
        job_key: `reconcile:${order.id}:${attempt.id}`,
        order_id: order.id,
        registration_id: order.registration_id,
        job_type: "reconcile_payment",
        status: "queued",
        last_error: msg,
      },
      { onConflict: "job_key" }
    );

    return {
      success: false,
      uncertain: true,
      error: "Koneksi ke penyedia pembayaran terganggu. Status pesanan sedang direkonsiliasi.",
    };
  }
}

/**
 * AC-03.3 & AC-03.4: Verifikasi otoritatif pembayaran tiket ke API Mayar (`GET /transactions/{id}`)
 * lalu panggil RPC atomik `confirm_event_order`.
 */
export async function checkEventPayment(
  orderId: string,
  source: "webhook" | "polling" | "manual" | "reconcile"
): Promise<EventPaymentCheckResult> {
  const supabaseAdmin = createServiceRoleClient();

  const { data: order } = await supabaseAdmin
    .from("event_orders")
    .select("id, order_reference, total_amount, status, expires_at")
    .eq("id", orderId)
    .maybeSingle();

  if (!order) {
    return { status: "not_found", checkedProvider: false };
  }

  if (order.status === "paid" || order.status === "free") {
    return { status: order.status, checkedProvider: false, delivery: await deliverConfirmedTicket(order.id) };
  }
  if (order.status === "refunded" || order.status === "cancelled") {
    return { status: order.status, checkedProvider: false };
  }

  const { data: attempts } = await supabaseAdmin
    .from("event_payment_attempts")
    .select("id, mayar_transaction_id, status")
    .eq("order_id", order.id)
    .not("mayar_transaction_id", "is", null)
    .order("created_at", { ascending: false })
    .limit(3);

  if (!attempts || attempts.length === 0) {
    return {
      status: order.status === "review" ? "review" : "pending",
      checkedProvider: false,
      reason: "Belum ada ID transaksi vendor tersimpan.",
    };
  }

  const nowIso = new Date().toISOString();

  for (const attempt of attempts) {
    const txId = attempt.mayar_transaction_id as string;
    const tx = await getTransaction(txId);

    await supabaseAdmin
      .from("event_payment_attempts")
      .update({ last_checked_at: nowIso, updated_at: nowIso })
      .eq("id", attempt.id);

    const providerStatus = (tx.status || "").toLowerCase();
    const extraOrderId =
      tx.extraData && typeof tx.extraData.orderId === "string"
        ? tx.extraData.orderId.trim()
        : null;

    if (extraOrderId && extraOrderId !== order.order_reference) {
      await supabaseAdmin
        .from("event_orders")
        .update({
          status: "review",
          review_reason: `Referensi Mayar (${extraOrderId}) tidak cocok dengan ${order.order_reference}`,
          updated_at: nowIso,
        })
        .eq("id", order.id);
      return {
        status: "review",
        checkedProvider: true,
        reason: "Referensi pesanan tidak cocok.",
      };
    }

    if (providerStatus === "paid" || providerStatus === "settled") {
      const verifiedAmount = Math.round(Number(tx.amount) || 0);
      const { data: rpcStatus, error: rpcErr } = await supabaseAdmin.rpc(
        "confirm_event_order",
        {
          p_order_id: order.id,
          p_source: source,
          p_verified_amount: verifiedAmount,
        }
      );

      if (rpcErr) {
        console.error("[checkEventPayment] confirm_event_order error:", rpcErr);
        return {
          status: "pending",
          checkedProvider: true,
          reason: rpcErr.message,
        };
      }

      await supabaseAdmin
        .from("event_payment_attempts")
        .update({ status: "paid", updated_at: nowIso })
        .eq("id", attempt.id);

      if (rpcStatus === "confirmed" || rpcStatus === "already_confirmed") {
        // Jalankan pemenuhan membership (jika enroll) secara terpisah — gagalnya aktivasi tidak membatalkan tiket
        const [, delivery] = await Promise.all([
          processMembershipFulfillment(order.id).catch((err) => {
            console.error("[checkEventPayment] fulfillment warning:", err);
          }),
          deliverConfirmedTicket(order.id),
        ]);
        return { status: "paid", checkedProvider: true, delivery };
      }

      if (rpcStatus === "amount_mismatch" || rpcStatus === "late_payment_review") {
        return {
          status: "review",
          checkedProvider: true,
          reason: String(rpcStatus),
        };
      }
    }

    if (providerStatus === "expired" || providerStatus === "cancelled") {
      await supabaseAdmin
        .from("event_payment_attempts")
        .update({ status: "expired", updated_at: nowIso })
        .eq("id", attempt.id);
    }
  }

  return { status: "pending", checkedProvider: true };
}

/**
 * Mencari `event_orders.id` berdasarkan ID transaksi Mayar yang tersimpan di `event_payment_attempts`.
 */
export async function findEventOrderIdByMayarTransactionId(
  mayarTransactionId: string
): Promise<string | null> {
  const supabaseAdmin = createServiceRoleClient();
  const { data, error } = await supabaseAdmin
    .from("event_payment_attempts")
    .select("order_id")
    .eq("mayar_transaction_id", mayarTransactionId.trim())
    .maybeSingle();

  if (error || !data?.order_id) return null;
  return data.order_id as string;
}
