import "server-only";

import crypto from "node:crypto";
import nodemailer from "nodemailer";
import QRCode from "qrcode";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { buildEventConfirmationEmail } from "@/lib/email-templates/event-confirmation";
import { formatWibSchedule } from "@/lib/events/public-catalog";
import { siteUrl } from "@/lib/seo";
import { googleMapsUrl, type WorkshopDetails } from "@/lib/events/workshop-details";
import { isActiveTicket, isWorkshopTicketCode, type WorkshopTicketData } from "@/lib/events/workshop-ticket";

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
  const { error } = await supabaseAdmin.from("event_access_tokens").insert([
    {
      order_id: orderId,
      registration_id: registrationId,
      token_hash: tokenHash,
      purpose: "magic_link",
      expires_at: expiresAt,
    },
  ]);

  if (error) throw new Error("Gagal menyimpan tautan akses pesanan.");
  return rawToken;
}

export async function buildTicketQr(ticketCode: string) {
  if (!isWorkshopTicketCode(ticketCode)) throw new Error("Kode tiket tidak valid.");
  return {
    filename: "tiket.png",
    cid: `tiket-${crypto.randomUUID()}@panggungkreator.com`,
    contentType: "image/png",
    content: await QRCode.toBuffer(ticketCode, { width: 384, errorCorrectionLevel: "M", margin: 4 }),
  };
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
  orderId: string
): Promise<{ sent: boolean; messageId?: string; error?: string }> {
  const client = createServiceRoleClient();
  const now = new Date();
  const nowIso = now.toISOString();
  const { data: job, error: jobError } = await client.from("event_jobs")
    .select("id, status, attempts, max_attempts")
    .eq("job_key", `confirm:${orderId}:v1`)
    .eq("order_id", orderId)
    .eq("job_type", "send_confirmation")
    .maybeSingle();
  if (jobError) {
    console.error("[processConfirmationDelivery] Gagal membaca antrean:", jobError);
    return { sent: false, error: "Antrean pengiriman tiket tidak dapat dibaca." };
  }
  if (!job) return { sent: false, error: "Antrean pengiriman tiket belum tersedia." };
  if (job.status === "done") return { sent: true };
  if (job.attempts >= job.max_attempts) {
    return { sent: false, error: "Batas percobaan pengiriman email tercapai." };
  }
  if (!["queued", "retry", "processing"].includes(job.status)) {
    return { sent: false, error: "Pengiriman tiket sudah dihentikan." };
  }

  const attempt = job.attempts + 1;
  const lease = new Date(now.getTime() + 2 * 60_000).toISOString();
  const claim = client.from("event_jobs")
    .update({ status: "processing", attempts: attempt, leased_until: lease, updated_at: nowIso })
    .eq("id", job.id)
    .eq("status", job.status)
    .eq("attempts", job.attempts)
    .eq("max_attempts", job.max_attempts)
    .lte("next_run_at", nowIso);
  if (job.status === "processing") claim.lte("leased_until", nowIso);
  const { data: claimed, error: claimError } = await claim.select("id").maybeSingle();
  if (claimError) {
    console.error("[processConfirmationDelivery] Gagal mengklaim antrean:", claimError);
    return { sent: false, error: "Antrean pengiriman tiket tidak dapat diproses." };
  }
  if (!claimed) return { sent: false, error: "Email tiket sedang diproses atau belum waktunya dicoba ulang." };

  const finish = async (patch: {
    status: "done" | "retry" | "failed";
    last_error: string | null;
    provider_message_id?: string;
    next_run_at?: string;
  }) => {
    try {
      const { data, error } = await client.from("event_jobs")
        .update({ ...patch, leased_until: null, updated_at: new Date().toISOString() })
        .eq("id", job.id)
        .eq("status", "processing")
        .eq("attempts", attempt)
        .eq("leased_until", lease)
        .select("id")
        .maybeSingle();
      if (error || !data) throw error ?? new Error("Klaim pengiriman berubah.");
      return true;
    } catch (error) {
      console.error("[processConfirmationDelivery] Gagal mencatat hasil:", orderId, patch.provider_message_id, error);
      return false;
    }
  };

  let info: { messageId: string };
  let stableMessageId: string;
  try {
    const { data: order, error: orderError } = await client.from("event_orders")
      .select("id, order_reference, total_amount, registration_id, event_id, ticket_type_id, status")
      .eq("id", orderId).maybeSingle();
    if (orderError || !order) throw new Error("Pesanan tidak dapat dibaca.");

    const [registrationResult, eventResult, settingsResult, ticketResult, entitlementResult] =
      await Promise.all([
        client.from("event_registrations")
          .select("full_name, email_normalized, includes_membership_snapshot, status")
          .eq("id", order.registration_id).eq("event_id", order.event_id).maybeSingle(),
        client.from("events")
          .select("title, event_date, start_time, end_time, location")
          .eq("id", order.event_id).maybeSingle(),
        client.from("event_registration_settings")
          .select("slug, status, delivery_mode, location_instructions, support_contact, poster_url, poster_alt, options")
          .eq("event_id", order.event_id).maybeSingle(),
        client.from("event_ticket_types").select("name")
          .eq("id", order.ticket_type_id).eq("event_id", order.event_id).maybeSingle(),
        client.from("event_entitlements").select("ticket_code, status")
          .eq("order_id", order.id).eq("registration_id", order.registration_id)
          .eq("entitlement_type", "ticket").maybeSingle(),
      ]);
    if ([registrationResult, eventResult, settingsResult, ticketResult, entitlementResult].some((result) => result.error)) {
      throw new Error("Data tiket tidak dapat dibaca.");
    }
    const { data: reg } = registrationResult;
    const { data: ev } = eventResult;
    const { data: settings } = settingsResult;
    const { data: ticket } = ticketResult;
    const { data: ticketEnt } = entitlementResult;
    if (!reg || !ev || !settings?.slug || !ticket) {
      throw new Error("Data acara atau peserta belum lengkap.");
    }
    const ticketCode = ticketEnt?.ticket_code;
    if (!isActiveTicket(order.status, reg.status, ticketEnt?.status, settings.status, ticketCode)) {
      const error = "Pesanan ini tidak memiliki tiket aktif.";
      await finish({ status: "failed", last_error: error });
      return { sent: false, error };
    }

    const smtpHost = process.env.SMTP_HOST?.trim();
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    if (!smtpHost || !smtpUser || !smtpPass) throw new Error("Konfigurasi SMTP belum tersedia.");

    const qr = await buildTicketQr(ticketCode);
    const magicToken = await issueOrderMagicToken(order.id, order.registration_id);
    const orderAccessUrl = new URL(
      `/acara/${encodeURIComponent(settings.slug)}/pesanan/${encodeURIComponent(order.id)}?t=${encodeURIComponent(magicToken)}`,
      siteUrl
    ).href;
    const workshop = (settings.options as { workshop?: WorkshopDetails } | null)?.workshop;
    const data: WorkshopTicketData = {
      participantName: reg.full_name,
      eventTitle: ev.title,
      scheduleWib: formatWibSchedule(ev.event_date, ev.start_time, ev.end_time),
      locationLabel: ev.location,
      posterUrl: settings.poster_url ?? null,
      posterAlt: settings.poster_alt || ev.title,
      ticketName: ticket.name,
      ticketCode,
    };
    const email = buildEventConfirmationEmail({
      ...data,
      qrCid: qr.cid,
      deliveryMode: settings.delivery_mode === "online" ? "online" : "offline",
      locationInstructions: settings.location_instructions,
      mapsUrl: googleMapsUrl(workshop?.coordinates),
      orderReference: order.order_reference,
      totalAmount: order.total_amount,
      orderAccessUrl,
      includesMembership: Boolean(reg.includes_membership_snapshot),
      supportContact: settings.support_contact,
    });

    const port = Number(process.env.SMTP_PORT || 587);
    const transporter = nodemailer.createTransport({
      host: smtpHost, port, secure: port === 465,
      auth: { user: smtpUser, pass: smtpPass },
      connectionTimeout: 15_000, greetingTimeout: 15_000, socketTimeout: 30_000,
    });
    // A stable Message-ID helps reconcile retries after an ambiguous SMTP response.
    stableMessageId = `<workshop-ticket-${order.id}@${new URL(siteUrl).hostname}>`;
    info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `"Panggung Kreator" <${smtpUser}>`,
      to: reg.email_normalized,
      messageId: stableMessageId,
      ...email,
      attachments: [qr],
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message.slice(0, 240) : "Pengiriman email gagal";
    const recorded = await finish({
      status: attempt >= job.max_attempts ? "failed" : "retry",
      last_error: reason,
      next_run_at: new Date(Date.now() + 5 * 60_000).toISOString(),
    });
    return { sent: false, error: recorded ? "Email tiket belum terkirim." : "Hasil pengiriman email belum tercatat." };
  }

  const messageId = info.messageId || stableMessageId;
  const recorded = await finish({ status: "done", provider_message_id: messageId, last_error: null });
  return recorded
    ? { sent: true, messageId }
    : { sent: true, messageId, error: "Email diterima SMTP, tetapi status pengiriman belum tercatat." };
}
