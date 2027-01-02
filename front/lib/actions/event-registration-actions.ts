"use server";

import crypto from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import {
  extractOptionalProfileSnapshot,
  normalizeEmail,
  normalizeWhatsAppInternational,
  type MembershipProfileFieldsInput,
} from "@/lib/membership/profile-fields";
import {
  resolveRegistrationMode,
  validateRegistrationSubmission,
  type RegistrationMemberState,
  type RegistrationMode,
} from "@/lib/events/registration";
import type { EventCustomQuestion } from "@/lib/events/catalog";

// Best-effort in-memory rate limit per email/WA
const submitHits = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = submitHits.get(key);
  if (!entry || now > entry.resetAt) {
    submitHits.set(key, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 10;
}

export interface CreateEventRegistrationInput extends MembershipProfileFieldsInput {
  eventSlug: string;
  ticketTypeId: string;
  expectedPrice: number;
  expectedTermsVersion: string;
  accepted_event_terms: boolean;
  accepted_membership_terms: boolean;
  accepted_wa_opt_in?: boolean;
  answers?: Record<string, string>;
}

export interface CreateEventRegistrationResult {
  success: boolean;
  registrationId?: string;
  mode?: RegistrationMode;
  needsReview?: boolean;
  existingMemberDetected?: boolean;
  priceChanged?: boolean;
  error?: string;
  fieldErrors?: Array<{ field: string; message: string }>;
}

/**
 * AC-02.2: Membuat draf pendaftaran acara dengan verifikasi identitas berbasis sesi server.
 * Tidak membuat Auth user dan tidak menahan kursi saat draf dibuat.
 */
export async function createEventRegistrationDraftAction(
  input: CreateEventRegistrationInput
): Promise<CreateEventRegistrationResult> {
  const emailNorm = normalizeEmail(input.email);
  const waNorm = normalizeWhatsAppInternational(input.whatsapp_number);

  if (isRateLimited(`${input.eventSlug}:${emailNorm || waNorm}`)) {
    return {
      success: false,
      error: "Terlalu banyak percobaan pendaftaran. Silakan tunggu 1 menit lalu coba lagi.",
    };
  }

  const supabaseUser = await createClient();
  const {
    data: { user },
  } = await supabaseUser.auth.getUser();

  const supabaseAdmin = createServiceRoleClient();

  // 1. Ambil definisi acara & tiket dari database (jangan percaya payload klien)
  const { data: settings } = await supabaseAdmin
    .from("event_registration_settings")
    .select(
      "event_id, slug, status, includes_membership, terms_version, custom_questions, allow_public_checkout, registration_opens_at, registration_closes_at, events!inner(id, is_published)"
    )
    .eq("slug", input.eventSlug.trim().toLowerCase())
    .maybeSingle();

  if (!settings || settings.status !== "published" || !settings.allow_public_checkout) {
    return {
      success: false,
      error: "Pendaftaran untuk acara ini tidak tersedia atau sudah ditutup.",
    };
  }

  const { data: ticket } = await supabaseAdmin
    .from("event_ticket_types")
    .select("id, event_id, name, price, quota, audience, archived_at")
    .eq("id", input.ticketTypeId)
    .eq("event_id", settings.event_id)
    .is("archived_at", null)
    .maybeSingle();

  if (!ticket) {
    return { success: false, error: "Kategori tiket tidak valid atau tidak tersedia." };
  }

  // Re-validasi harga & versi syarat
  if (
    ticket.price !== input.expectedPrice ||
    settings.terms_version !== input.expectedTermsVersion
  ) {
    return {
      success: false,
      priceChanged: true,
      error:
        "Harga tiket atau ketentuan acara baru saja diperbarui. Silakan tinjau ulang sebelum melanjutkan.",
    };
  }

  // 2. Tentukan memberState HANYA dari sesi server + pencocokan kontak non-leaking
  let memberState: RegistrationMemberState = "anonymous_no_match";
  let resolvedMemberId: string | null = null;
  let initialMemberStatus: "nonmember" | "active_member" | "pending_member" | "conflict" =
    "nonmember";

  if (user) {
    const { data: sessionMember } = await supabaseAdmin
      .from("members")
      .select("id, payment_status, membership_tier, role")
      .eq("id", user.id)
      .maybeSingle();

    if (sessionMember) {
      resolvedMemberId = sessionMember.id;
      const isPaid =
        sessionMember.payment_status === "paid" ||
        sessionMember.role === "admin" ||
        sessionMember.membership_tier === "regular" ||
        sessionMember.membership_tier === "mvp";

      if (isPaid) {
        memberState = "authenticated_active";
        initialMemberStatus = "active_member";
      } else {
        memberState = "authenticated_pending";
        initialMemberStatus = "pending_member";
      }
    }
  } else {
    // Cek apakah email atau WA sudah terdaftar pada akun member lama (tanpa membocorkan detail akun)
    const { data: matches } = await supabaseAdmin
      .from("members")
      .select("id")
      .or(`email.ilike.${emailNorm},whatsapp_number.eq.${waNorm}`)
      .limit(2);

    if (matches && matches.length > 1) {
      memberState = "conflict";
      initialMemberStatus = "conflict";
    } else if (matches && matches.length === 1) {
      memberState = "anonymous_existing_contact";
      initialMemberStatus = "active_member";
    }
  }

  // Cek syarat audience tiket
  if (ticket.audience === "member" && memberState !== "authenticated_active") {
    return {
      success: false,
      error: "Kategori tiket ini khusus untuk member aktif. Silakan masuk terlebih dahulu.",
    };
  }

  const mode = resolveRegistrationMode(memberState, Boolean(settings.includes_membership));

  if (mode === "verify") {
    const isExistingMember = memberState === "anonymous_existing_contact";
    return {
      success: false,
      mode: "verify",
      needsReview: true,
      existingMemberDetected: isExistingMember,
      error: isExistingMember
        ? "Email atau nomor WhatsApp ini sudah terdaftar sebagai member Panggung Kreator. Masuk dulu agar tidak perlu isi ulang data."
        : "Status akun Anda memerlukan verifikasi petugas sebelum melanjutkan pendaftaran ini. Silakan hubungi kontak bantuan acara.",
    };
  }

  // 3. Validasi form & pertanyaan dinamis dari definisi acara
  const customQuestions = Array.isArray(settings.custom_questions)
    ? (settings.custom_questions as EventCustomQuestion[])
    : [];

  const fieldErrors = validateRegistrationSubmission({
    mode,
    includesMembership: Boolean(settings.includes_membership),
    full_name: input.full_name,
    email: input.email,
    whatsapp_number: input.whatsapp_number,
    stage_name: input.stage_name,
    instagram_handle: input.instagram_handle,
    tiktok_handle: input.tiktok_handle,
    profession: input.profession,
    accepted_event_terms: input.accepted_event_terms,
    accepted_membership_terms: input.accepted_membership_terms,
    customQuestions,
    answers: input.answers,
  });

  if (fieldErrors.length > 0) {
    return {
      success: false,
      error: fieldErrors[0].message,
      fieldErrors,
    };
  }

  const verifiedIdentityKey = resolvedMemberId
    ? `member:${resolvedMemberId}`
    : `email:${emailNorm}`;

  // Sanitasi jawaban agar hanya field yang ada di definisi acara
  const sanitizedAnswers: Record<string, string> = {};
  for (const q of customQuestions) {
    const val = input.answers?.[q.id];
    if (typeof val === "string" && val.trim()) {
      sanitizedAnswers[q.id] = val.trim();
    }
  }

  const profileSnapshot =
    mode === "enroll"
      ? extractOptionalProfileSnapshot(input)
      : input.profession?.trim()
        ? { profession: input.profession.trim() }
        : {};

  // 4. Simpan draf pendaftaran (tidak menahan kursi)
  const { data: inserted, error: insErr } = await supabaseAdmin
    .from("event_registrations")
    .insert([
      {
        event_id: settings.event_id,
        ticket_type_id: ticket.id,
        member_id: resolvedMemberId,
        registration_mode: mode,
        full_name: input.full_name.trim(),
        email_normalized: emailNorm,
        whatsapp_normalized: waNorm,
        verified_identity_key: verifiedIdentityKey,
        profile_snapshot: profileSnapshot,
        answers: sanitizedAnswers,
        terms_version: settings.terms_version || "v1",
        accepted_event_terms: Boolean(input.accepted_event_terms),
        accepted_membership_terms:
          mode === "enroll" ? Boolean(input.accepted_membership_terms) : false,
        accepted_wa_opt_in: Boolean(input.accepted_wa_opt_in),
        initial_member_status: initialMemberStatus,
        includes_membership_snapshot: Boolean(settings.includes_membership),
        status: "draft",
      },
    ])
    .select("id")
    .single();

  if (insErr) {
    console.error("[createEventRegistrationDraftAction]", insErr);
    return {
      success: false,
      error: "Gagal menyimpan formulir pendaftaran. Silakan coba lagi.",
    };
  }

  return {
    success: true,
    registrationId: inserted.id as string,
    mode,
  };
}

/**
 * Helper untuk membuat idempotency key per submit di server.
 */
export async function generateRegistrationRequestKey(registrationId: string) {
  return `req_${registrationId}_${crypto.randomBytes(6).toString("hex")}`;
}
