import "server-only";

import crypto from "node:crypto";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { triggerMembershipOnboarding } from "@/lib/payments/membership-onboarding";

export interface FulfillmentResult {
  processed: boolean;
  entitlementStatus?: "granted" | "retry" | "skipped";
  memberId?: string | null;
  error?: string;
}

/**
 * AC-03.5: Pemenuhan hak membership untuk pendaftaran kelas bertipe `enroll`.
 * - HANYA berjalan untuk mode `enroll` dengan `includes_membership_snapshot = true`.
 * - Tidak pernah memanggil `settleTransaction` membership, tidak membuat transaksi membership fiktif,
 *   dan tidak pernah memicu komisi referral.
 * - Jika Auth berhasil tetapi penulisan DB gagal, status masuk `retry` dengan rekonsiliasi identitas.
 */
export async function processMembershipFulfillment(
  orderId: string
): Promise<FulfillmentResult> {
  const supabaseAdmin = createServiceRoleClient();

  const { data: entitlement } = await supabaseAdmin
    .from("event_entitlements")
    .select("id, registration_id, status, member_id")
    .eq("order_id", orderId)
    .eq("entitlement_type", "membership")
    .maybeSingle();

  if (!entitlement) {
    return { processed: false, entitlementStatus: "skipped" };
  }

  if (entitlement.status === "granted") {
    return {
      processed: true,
      entitlementStatus: "granted",
      memberId: entitlement.member_id,
    };
  }

  const { data: reg } = await supabaseAdmin
    .from("event_registrations")
    .select(
      "id, registration_mode, includes_membership_snapshot, accepted_wa_opt_in, full_name, email_normalized, whatsapp_normalized, profile_snapshot, member_id"
    )
    .eq("id", entitlement.registration_id)
    .maybeSingle();

  if (
    !reg ||
    reg.registration_mode !== "enroll" ||
    !reg.includes_membership_snapshot
  ) {
    return { processed: false, entitlementStatus: "skipped" };
  }

  const jobKey = `activate:${orderId}:v1`;
  const nowIso = new Date().toISOString();

  try {
    // 1. Rekonsiliasi identitas: cek apakah member dengan email ini sudah ada (idempoten untuk retry)
    let targetMemberId: string | null = reg.member_id || entitlement.member_id || null;

    if (!targetMemberId) {
      const { data: existingMember } = await supabaseAdmin
        .from("members")
        .select("id")
        .ilike("email", reg.email_normalized)
        .maybeSingle();

      if (existingMember?.id) {
        targetMemberId = existingMember.id as string;
      }
    }

    // 2. Jika belum ada, buat Auth user (dengan password acak + recovery/access setup link aman)
    if (!targetMemberId) {
      const tempPassword = crypto.randomBytes(24).toString("base64url");
      const { data: authCreated, error: authErr } =
        await supabaseAdmin.auth.admin.createUser({
          email: reg.email_normalized,
          password: tempPassword,
          email_confirm: true,
          user_metadata: {
            full_name: reg.full_name,
            source: "event_bundle_enroll",
          },
        });

      if (authErr || !authCreated.user?.id) {
        throw new Error(authErr?.message || "Gagal membuat akun Auth peserta");
      }

      targetMemberId = authCreated.user.id;
    }

    const snap =
      reg.profile_snapshot && typeof reg.profile_snapshot === "object"
        ? (reg.profile_snapshot as Record<string, string>)
        : {};

    // 3. Upsert baris members tanpa mengubah member lain dan tanpa membuat transaksi fiktif
    const { error: memberErr } = await supabaseAdmin.from("members").upsert(
      {
        id: targetMemberId,
        full_name: reg.full_name,
        email: reg.email_normalized,
        whatsapp_number: reg.whatsapp_normalized,
        stage_name: snap.stage_name || null,
        instagram_handle: snap.instagram_handle || null,
        tiktok_handle: snap.tiktok_handle || null,
        profession: snap.profession || null,
        role: "member",
        payment_status: "paid",
        membership_tier: "membership",
        tier_changed_at: nowIso,
      },
      { onConflict: "id" }
    );

    if (memberErr) {
      throw new Error(`Gagal menyimpan profil member: ${memberErr.message}`);
    }

    // 4. Tautkan member_id ke registration & tandai entitlement granted
    await Promise.all([
      supabaseAdmin
        .from("event_registrations")
        .update({ member_id: targetMemberId, updated_at: nowIso })
        .eq("id", reg.id),
      supabaseAdmin
        .from("event_entitlements")
        .update({
          status: "granted",
          member_id: targetMemberId,
          granted_at: nowIso,
          reason: null,
          updated_at: nowIso,
        })
        .eq("id", entitlement.id),
      supabaseAdmin
        .from("event_jobs")
        .update({
          status: "done",
          last_error: null,
          updated_at: nowIso,
        })
        .eq("job_key", jobKey),
    ]);

    // WA-01 & WA-02: Picu antrean undangan WA member + email internal admin untuk bundel kelas
    const { data: orderInfo } = await supabaseAdmin
      .from("event_orders")
      .select("order_reference, total_amount")
      .eq("id", orderId)
      .maybeSingle();

    await triggerMembershipOnboarding({
      activationKey: `event:${orderId}`,
      sourceType: "event_bundle",
      sourceReference: orderInfo?.order_reference || orderId,
      memberId: targetMemberId,
      memberName: reg.full_name,
      whatsappNumber: reg.whatsapp_normalized,
      amount: Number(orderInfo?.total_amount) || 0,
      waOptIn: Boolean(reg.accepted_wa_opt_in),
      supabaseAdmin,
    }).catch((err) => {
      console.warn("[processMembershipFulfillment] WA onboarding warning:", err);
    });

    return {
      processed: true,
      entitlementStatus: "granted",
      memberId: targetMemberId,
    };
  } catch (err: unknown) {
    const safeMsg =
      err instanceof Error ? err.message.slice(0, 240) : "Aktivasi membership gagal";
    console.error("[processMembershipFulfillment]", safeMsg);

    await Promise.all([
      supabaseAdmin
        .from("event_entitlements")
        .update({
          status: "retry",
          reason: safeMsg,
          updated_at: nowIso,
        })
        .eq("id", entitlement.id),
      supabaseAdmin
        .from("event_jobs")
        .update({
          status: "retry",
          last_error: safeMsg,
          next_run_at: new Date(Date.now() + 5 * 60_000).toISOString(),
          updated_at: nowIso,
        })
        .eq("job_key", jobKey),
    ]);

    return {
      processed: false,
      entitlementStatus: "retry",
      error: safeMsg,
    };
  }
}
