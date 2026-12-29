import "server-only";

import { DEFAULT_ADMIN_URL, PUBLIC_SITE_URL } from "@/lib/utils/url";
import nodemailer from "nodemailer";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { normalizeWhatsAppInternational } from "@/lib/membership/profile-fields";
import { resolveMembershipGroupInvite } from "./membership-whatsapp";
import { buildAdminMembershipAlertEmail } from "@/lib/email-templates/admin-membership-alert";
import { SUPER_ADMIN_EMAIL } from "@/lib/constants";

export type MembershipOnboardingSource = "membership_checkout" | "event_bundle";

export type WaDeliveryStatus =
  | "queued"
  | "sent"
  | "failed"
  | "needs_followup"
  | "not_configured"
  | "skipped_no_opt_in";

export interface PreconditionEvaluation {
  canSend: boolean;
  normalizedWa: string | null;
  status?: WaDeliveryStatus;
  reason?: string;
}

export function isValidIndonesianWhatsApp(normalizedWa: string): boolean {
  return /^628\d{8,12}$/.test(normalizedWa);
}

/**
 * WA-01: Validasi prasyarat sebelum mengirim undangan WA ke member.
 * Tidak pernah mengklaim terkirim jika opt-in kosong, nomor tidak valid, tautan grup dicabut,
 * atau penyedia WA resmi belum dikonfigurasi.
 */
export function evaluateWhatsAppInvitePreconditions(input: {
  whatsappNumber?: string | null;
  waOptIn: boolean;
  inviteUrl: string | null;
  hasOfficialProvider: boolean;
}): PreconditionEvaluation {
  const normalizedWa = normalizeWhatsAppInternational(input.whatsappNumber || "");

  if (!input.waOptIn) {
    return {
      canSend: false,
      normalizedWa: isValidIndonesianWhatsApp(normalizedWa) ? normalizedWa : null,
      status: "skipped_no_opt_in",
      reason: "Member tidak memilih persetujuan pesan WhatsApp.",
    };
  }

  if (!isValidIndonesianWhatsApp(normalizedWa)) {
    return {
      canSend: false,
      normalizedWa: null,
      status: "needs_followup",
      reason: "Nomor WhatsApp member tidak valid atau belum lengkap.",
    };
  }

  if (!input.inviteUrl) {
    return {
      canSend: false,
      normalizedWa,
      status: "needs_followup",
      reason: "Tautan undangan grup WhatsApp belum diatur atau sedang dicabut.",
    };
  }

  if (!input.hasOfficialProvider) {
    return {
      canSend: false,
      normalizedWa,
      status: "not_configured",
      reason: "Kanal WhatsApp resmi organisasi belum dikonfigurasi.",
    };
  }

  return {
    canSend: true,
    normalizedWa,
  };
}

export interface SendWhatsAppResult {
  ok: boolean;
  status: "sent" | "failed" | "not_configured";
  messageId: string | null;
  error: string | null;
}

export function hasConfiguredWhatsAppProvider(): boolean {
  const officialUrl = process.env.WHATSAPP_OFFICIAL_API_URL?.trim();
  const officialToken = process.env.WHATSAPP_OFFICIAL_TOKEN?.trim();
  const fonnteToken = process.env.FONNTE_TOKEN?.trim();
  return Boolean((officialUrl && officialToken) || fonnteToken);
}

export async function sendMemberWhatsAppInvite(params: {
  normalizedWa: string;
  memberName: string;
  inviteUrl: string;
  fetchImpl?: typeof fetch;
}): Promise<SendWhatsAppResult> {
  const fetchFn = params.fetchImpl || fetch;
  const officialUrl = process.env.WHATSAPP_OFFICIAL_API_URL?.trim();
  const officialToken = process.env.WHATSAPP_OFFICIAL_TOKEN?.trim();
  const fonnteToken = process.env.FONNTE_TOKEN?.trim();

  const message = [
    `Halo ${params.memberName.replace(/\s+/g, " ").trim()}, selamat bergabung di Panggung Kreator!`,
    "",
    "Membership Anda sudah aktif. Silakan bergabung ke Grup WhatsApp Member melalui tautan berikut:",
    params.inviteUrl,
    "",
    `Jika tombol di atas tidak dapat dibuka, Anda juga dapat mengaksesnya melalui Profil Saya di ${PUBLIC_SITE_URL}/myprofile`,
  ].join("\n");

  if (officialUrl && officialToken) {
    try {
      const res = await fetchFn(officialUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${officialToken}`,
        },
        body: JSON.stringify({
          to: params.normalizedWa,
          template: "membership_group_invite",
          message,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) {
        return {
          ok: false,
          status: "failed",
          messageId: null,
          error: `Penyedia WA mengembalikan status HTTP ${res.status}`,
        };
      }

      const data = (await res.json().catch(() => null)) as { id?: string; messageId?: string } | null;
      return {
        ok: true,
        status: "sent",
        messageId: data?.messageId || data?.id || null,
        error: null,
      };
    } catch {
      return {
        ok: false,
        status: "failed",
        messageId: null,
        error: "Penyedia WhatsApp resmi tidak dapat dijangkau (timeout/jaringan).",
      };
    }
  }

  if (fonnteToken) {
    try {
      const res = await fetchFn("https://api.fonnte.com/send", {
        method: "POST",
        headers: { Authorization: fonnteToken },
        body: new URLSearchParams({
          target: params.normalizedWa,
          message,
          countryCode: "62",
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) {
        return {
          ok: false,
          status: "failed",
          messageId: null,
          error: `Fonnte mengembalikan status HTTP ${res.status}`,
        };
      }

      const data = (await res.json().catch(() => null)) as { status?: boolean; id?: string[] } | null;
      if (data?.status !== true) {
        return {
          ok: false,
          status: "failed",
          messageId: null,
          error: "Fonnte menolak permintaan pengiriman undangan WA.",
        };
      }

      return {
        ok: true,
        status: "sent",
        messageId: Array.isArray(data.id) ? data.id[0] ?? null : null,
        error: null,
      };
    } catch {
      return {
        ok: false,
        status: "failed",
        messageId: null,
        error: "Layanan WhatsApp tidak dapat dijangkau (timeout/jaringan).",
      };
    }
  }

  return {
    ok: false,
    status: "not_configured",
    messageId: null,
    error: "Kanal WhatsApp resmi organisasi belum dikonfigurasi.",
  };
}

export function getAuthorizedAdminAlertEmails(): string[] {
  const configured = process.env.ADMIN_ONBOARDING_NOTIFY_EMAILS?.trim();
  if (configured) {
    return configured
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
  }
  const fallback =
    process.env.SUPER_ADMIN_EMAIL?.trim() ||
    process.env.SMTP_USER?.trim() ||
    SUPER_ADMIN_EMAIL;
  return fallback ? [fallback] : [];
}

export interface TriggerMembershipOnboardingInput {
  activationKey: string;
  sourceType: MembershipOnboardingSource;
  sourceReference: string;
  memberId: string;
  memberName: string;
  whatsappNumber?: string | null;
  amount: number;
  waOptIn: boolean;
  activatedAt?: Date;
  supabaseAdmin?: ReturnType<typeof createServiceRoleClient>;
  sendWaImpl?: typeof sendMemberWhatsAppInvite;
  sendAdminEmailImpl?: (params: {
    to: string[];
    subject: string;
    html: string;
    text: string;
  }) => Promise<{ ok: boolean; messageId?: string | null; error?: string | null }>;
}

async function defaultSendAdminEmail(params: {
  to: string[];
  subject: string;
  html: string;
  text: string;
}): Promise<{ ok: boolean; messageId?: string | null; error?: string | null }> {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (!smtpUser || !smtpPass || params.to.length === 0) {
    return { ok: false, error: "SMTP atau penerima email admin belum dikonfigurasi." };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: parseInt(process.env.SMTP_PORT || "465", 10),
      secure: process.env.SMTP_SECURE === "false" ? false : true,
      auth: { user: smtpUser, pass: smtpPass },
    });

    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `"Panggung Kreator Ops" <${smtpUser}>`,
      to: params.to.join(", "),
      subject: params.subject,
      html: params.html,
      text: params.text,
    });

    return { ok: true, messageId: info.messageId || null };
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message.slice(0, 200) : "Gagal mengirim email admin";
    return { ok: false, error: msg };
  }
}

/**
 * WA-01 & WA-02: Orkestrasi idempoten undangan WA member + email internal admin setelah
 * aktivasi membership sah (baik dari Checkout Membership maupun Bundel Kelas).
 * Kegagalan pengiriman tidak pernah membatalkan hak member.
 */
export async function triggerMembershipOnboarding(
  input: TriggerMembershipOnboardingInput
): Promise<{
  waStatus: WaDeliveryStatus;
  adminEmailStatus: WaDeliveryStatus;
  replayed?: boolean;
}> {
  const supabaseAdmin = input.supabaseAdmin || createServiceRoleClient();
  const sendWa = input.sendWaImpl || sendMemberWhatsAppInvite;
  const sendEmail = input.sendAdminEmailImpl || defaultSendAdminEmail;
  const now = input.activatedAt || new Date();
  const nowIso = now.toISOString();

  const inviteUrl = await resolveMembershipGroupInvite();
  const evalResult = evaluateWhatsAppInvitePreconditions({
    whatsappNumber: input.whatsappNumber,
    waOptIn: input.waOptIn,
    inviteUrl,
    hasOfficialProvider: Boolean(input.sendWaImpl) || hasConfiguredWhatsAppProvider(),
  });

  // 1. Cek idempotensi kanal member_whatsapp
  const { data: existingWa } = await supabaseAdmin
    .from("membership_wa_deliveries")
    .select("id, status, attempts, max_attempts, last_error")
    .eq("activation_key", input.activationKey)
    .eq("channel", "member_whatsapp")
    .maybeSingle();

  let waStatus: WaDeliveryStatus = "queued";
  let waError: string | null = null;
  let waMessageId: string | null = null;
  let waReplayed = false;

  if (existingWa?.status === "sent") {
    waStatus = "sent";
    waReplayed = true;
  } else {
    const attempts = (existingWa?.attempts || 0) + 1;
    if (!evalResult.canSend) {
      waStatus = evalResult.status || "needs_followup";
      waError = evalResult.reason || null;
    } else if (evalResult.normalizedWa && inviteUrl) {
      const sent = await sendWa({
        normalizedWa: evalResult.normalizedWa,
        memberName: input.memberName,
        inviteUrl,
      });
      waStatus = sent.ok ? "sent" : sent.status;
      waMessageId = sent.messageId;
      waError = sent.error;
    }

    const waRow = {
      activation_key: input.activationKey,
      source_type: input.sourceType,
      source_reference: input.sourceReference,
      member_id: input.memberId,
      channel: "member_whatsapp",
      recipient: evalResult.normalizedWa,
      wa_opt_in: input.waOptIn,
      amount: Math.max(0, Math.round(input.amount || 0)),
      status: waStatus,
      attempts,
      provider_message_id: waMessageId,
      last_error: waError,
      sent_at: waStatus === "sent" ? nowIso : null,
      next_retry_at:
        waStatus === "failed" && attempts < (existingWa?.max_attempts || 3)
          ? new Date(Date.now() + 5 * 60_000).toISOString()
          : null,
      updated_at: nowIso,
    };

    await supabaseAdmin
      .from("membership_wa_deliveries")
      .upsert(waRow, { onConflict: "activation_key,channel" });
  }

  // 2. Cek idempotensi kanal admin_email (dikirim tepat sekali per aktivasi)
  const { data: existingAdminEmail } = await supabaseAdmin
    .from("membership_wa_deliveries")
    .select("id, status, attempts")
    .eq("activation_key", input.activationKey)
    .eq("channel", "admin_email")
    .maybeSingle();

  let adminEmailStatus: WaDeliveryStatus = "queued";

  if (existingAdminEmail?.status === "sent") {
    adminEmailStatus = "sent";
  } else {
    const recipients = getAuthorizedAdminAlertEmails();
    const activatedAtWib = now.toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }) + " WIB";

    const adminDashboardUrl = new URL("/payment", process.env.NEXT_PUBLIC_ADMIN_URL || DEFAULT_ADMIN_URL);
    adminDashboardUrl.searchParams.set("order", input.sourceReference);

    const emailContent = buildAdminMembershipAlertEmail({
      memberName: input.memberName,
      whatsappNormalized: evalResult.normalizedWa,
      sourceType: input.sourceType,
      sourceReference: input.sourceReference,
      amount: input.amount,
      activatedAtWib,
      waInviteStatus: waStatus,
      waInviteError: waError,
      adminDashboardUrl: adminDashboardUrl.href,
    });

    const emailRes = await sendEmail({
      to: recipients,
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.text,
    });

    adminEmailStatus = emailRes.ok ? "sent" : "failed";

    await supabaseAdmin.from("membership_wa_deliveries").upsert(
      {
        activation_key: input.activationKey,
        source_type: input.sourceType,
        source_reference: input.sourceReference,
        member_id: input.memberId,
        channel: "admin_email",
        recipient: recipients.join(", "),
        wa_opt_in: input.waOptIn,
        amount: Math.max(0, Math.round(input.amount || 0)),
        status: adminEmailStatus,
        attempts: (existingAdminEmail?.attempts || 0) + 1,
        provider_message_id: emailRes.messageId || null,
        last_error: emailRes.error || null,
        sent_at: emailRes.ok ? nowIso : null,
        updated_at: nowIso,
      },
      { onConflict: "activation_key,channel" }
    );
  }

  return {
    waStatus,
    adminEmailStatus,
    replayed: waReplayed && existingAdminEmail?.status === "sent",
  };
}
