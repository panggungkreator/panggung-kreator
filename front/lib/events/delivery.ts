import "server-only";

import crypto from "node:crypto";
import nodemailer from "nodemailer";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { buildEventConfirmationEmail } from "@/lib/email-templates/event-confirmation";
import { formatWibSchedule } from "@/lib/events/public-catalog";
import { siteUrl } from "@/lib/seo";

export function hashAccessToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

/**
 * Menerbitkan token akses sekali pakai / berbatas waktu untuk membuka halaman pesanan.
 * Hanya hash SHA-256 yang disimpan di database.
 */
export async function issueOrderMagicToken(
  orderId: string,
  registrationId: string,
  ttlHours: number = 72
): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashAccessToken(rawToken);
  const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000).toISOString();

  const supabaseAdmin = createServiceRoleClient();
  await supabaseAdmin.from("event_access_tokens").insert([
    {
      order_id: orderId,
      registration_id: registrationId,
      token_hash: tokenHash,
      purpose: "magic_link",
      expires_at: expiresAt,
    },
  ]);

  return rawToken;
}

/**
 * Verifikasi otorisasi pemilik pesanan:
 * - Member login yang `member_id`-nya cocok dengan `event_registrations.member_id`, ATAU
 * - Token akses valid dan belum kedaluwarsa yang hash-nya cocok di `event_access_tokens`.
 * ID pesanan di URL tidak pernah cukup sebagai otorisasi.
 */
export async function verifyOrderAccess(params: {
  orderId: string;
  sessionUserId?: string | null;
  rawToken?: string | null;
}): Promise<{ authorized: boolean; registrationId?: string }> {
  const supabaseAdmin = createServiceRoleClient();

  const { data: order } = await supabaseAdmin
    .from("event_orders")
    .select("id, registration_id")
    .eq("id", params.orderId)
    .maybeSingle();

  if (!order) return { authorized: false };

  if (params.sessionUserId) {
    const { data: reg } = await supabaseAdmin
      .from("event_registrations")
      .select("id, member_id")
      .eq("id", order.registration_id)
      .maybeSingle();

    if (reg?.member_id && reg.member_id === params.sessionUserId) {
      return { authorized: true, registrationId: reg.id as string };
    }
  }

  if (params.rawToken?.trim()) {
    const tokenHash = hashAccessToken(params.rawToken.trim());
    const { data: tokenRow } = await supabaseAdmin
      .from("event_access_tokens")
      .select("id, registration_id, expires_at")
      .eq("order_id", order.id)
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (tokenRow && new Date(tokenRow.expires_at).getTime() > Date.now()) {
      return {
        authorized: true,
        registrationId: tokenRow.registration_id as string,
      };
    }
  }

  return { authorized: false };
}

/**
 * AC-04.1: Memproses pengiriman email konfirmasi tiket dengan lease & batas retry.
 * Ticketing tidak bergantung pada koneksi WhatsApp.
 */
export async function processConfirmationDelivery(
  orderId: string,
  eventSlug: string
): Promise<{ sent: boolean; messageId?: string; error?: string }> {
  const supabaseAdmin = createServiceRoleClient();
  const jobKey = `confirm:${orderId}:v1`;
  const now = new Date();
  const nowIso = now.toISOString();

  const { data: job } = await supabaseAdmin
    .from("event_jobs")
    .select("id, status, attempts, max_attempts")
    .eq("job_key", jobKey)
    .maybeSingle();

  if (job?.status === "done") {
    return { sent: true };
  }
  if (job && job.attempts >= job.max_attempts) {
    return { sent: false, error: "Batas percobaan pengiriman email tercapai." };
  }

  if (job) {
    await supabaseAdmin
      .from("event_jobs")
      .update({
        status: "processing",
        attempts: job.attempts + 1,
        leased_until: new Date(Date.now() + 2 * 60_000).toISOString(),
        updated_at: nowIso,
      })
      .eq("id", job.id);
  }

  try {
    const { data: order } = await supabaseAdmin
      .from("event_orders")
      .select("id, order_reference, total_amount, registration_id, event_id, ticket_type_id")
      .eq("id", orderId)
      .maybeSingle();

    if (!order) throw new Error("Pesanan tidak ditemukan");

    const [{ data: reg }, { data: ev }, { data: settings }, { data: ticket }, { data: ticketEnt }] =
      await Promise.all([
        supabaseAdmin
          .from("event_registrations")
          .select("full_name, email_normalized, includes_membership_snapshot")
          .eq("id", order.registration_id)
          .maybeSingle(),
        supabaseAdmin
          .from("events")
          .select("title, event_date, start_time, end_time, location")
          .eq("id", order.event_id)
          .maybeSingle(),
        supabaseAdmin
          .from("event_registration_settings")
          .select("delivery_mode, location_instructions, support_contact")
          .eq("event_id", order.event_id)
          .maybeSingle(),
        supabaseAdmin
          .from("event_ticket_types")
          .select("name")
          .eq("id", order.ticket_type_id)
          .maybeSingle(),
        supabaseAdmin
          .from("event_entitlements")
          .select("ticket_code")
          .eq("order_id", order.id)
          .eq("entitlement_type", "ticket")
          .maybeSingle(),
      ]);

    if (!reg || !ev || !settings) {
      throw new Error("Data acara/peserta tidak lengkap untuk pengiriman email");
    }

    const magicToken = await issueOrderMagicToken(order.id, order.registration_id);
    const orderAccessUrl = new URL(
      `/acara/${eventSlug}/pesanan/${order.id}?t=${encodeURIComponent(magicToken)}`,
      siteUrl
    ).href;

    const emailContent = buildEventConfirmationEmail({
      participantName: reg.full_name,
      eventTitle: ev.title,
      scheduleWib: formatWibSchedule(ev.event_date, ev.start_time, ev.end_time),
      deliveryMode: settings.delivery_mode === "online" ? "online" : "offline",
      locationLabel: ev.location,
      locationInstructions: settings.location_instructions,
      orderReference: order.order_reference,
      ticketCode: ticketEnt?.ticket_code || order.order_reference,
      ticketName: ticket?.name || "Tiket",
      totalAmount: order.total_amount,
      orderAccessUrl,
      includesMembership: Boolean(reg.includes_membership_snapshot),
      supportContact: settings.support_contact,
    });

    const smtpHost = process.env.SMTP_HOST?.trim();
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();

    if (!smtpHost || !smtpUser || !smtpPass) {
      throw new Error("Konfigurasi SMTP belum tersedia di server");
    }

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT || 587) === 465,
      auth: { user: smtpUser, pass: smtpPass },
    });

    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `"Panggung Kreator" <${smtpUser}>`,
      to: reg.email_normalized,
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.text,
    });

    if (job) {
      await supabaseAdmin
        .from("event_jobs")
        .update({
          status: "done",
          provider_message_id: info.messageId || null,
          last_error: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", job.id);
    }

    return { sent: true, messageId: info.messageId };
  } catch (err: unknown) {
    const safeErr =
      err instanceof Error ? err.message.slice(0, 240) : "Pengiriman email gagal";
    if (job) {
      await supabaseAdmin
        .from("event_jobs")
        .update({
          status: job.attempts + 1 >= job.max_attempts ? "failed" : "retry",
          last_error: safeErr,
          next_run_at: new Date(Date.now() + 5 * 60_000).toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", job.id);
    }
    return { sent: false, error: safeErr };
  }
}
