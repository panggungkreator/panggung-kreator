"use server";

import { revalidatePath } from "next/cache";
import { resolveMembershipGroupInvite } from "@/lib/payments/membership-whatsapp";
import {
  evaluateWhatsAppInvitePreconditions,
  hasConfiguredWhatsAppProvider,
  sendMemberWhatsAppInvite,
} from "@/lib/payments/membership-onboarding";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { checkPermission } from "@/lib/check-permission";

export interface MembershipWhatsAppAccessState {
  status: "active" | "pending" | "none";
  source?: "membership_checkout" | "event_bundle";
  inviteUrl: string | null;
  activationKey?: string | null;
  message?: string;
}

/**
 * WA-01: Pemeriksaan hak grup WA membership terpadu (dipakai di halaman sukses,
 * halaman profil, halaman tiket bundel, dan pengiriman ulang).
 * - Mengizinkan transaksi membership `paid` ATAU hak bundel `event_entitlements` aktif (tidak dicabut).
 * - Mengembalikan status `pending` ("Pembayaran sedang diperiksa") bila pembayaran masih diproses.
 * - Peserta tiket kelas biasa (tanpa hak membership) menerima `null` / `status: "none"`.
 */
export async function getMyMembershipWhatsAppAction(): Promise<MembershipWhatsAppAccessState | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const supabaseAdmin = createServiceRoleClient();

  const [paidTxRes, pendingTxRes, activeEntRes, pendingEntRes] =
    await Promise.all([
      supabaseAdmin
        .from("transactions")
        .select("id, member:member_id!inner(payment_status)")
        .eq("member_id", user.id)
        .eq("status", "paid")
        .eq("member.payment_status", "paid")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabaseAdmin
        .from("transactions")
        .select("id")
        .eq("member_id", user.id)
        .eq("status", "pending")
        .limit(1)
        .maybeSingle(),
      supabaseAdmin
        .from("event_entitlements")
        .select("id, order_id")
        .eq("member_id", user.id)
        .eq("entitlement_type", "membership")
        .eq("status", "granted")
        .is("revoked_at", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabaseAdmin
        .from("event_entitlements")
        .select("id")
        .eq("member_id", user.id)
        .eq("entitlement_type", "membership")
        .in("status", ["pending", "retry"])
        .limit(1)
        .maybeSingle(),
    ]);

  if (paidTxRes.data) {
    return {
      status: "active",
      source: "membership_checkout",
      inviteUrl: await resolveMembershipGroupInvite(),
      activationKey: `tx:${paidTxRes.data.id}`,
    };
  }

  if (activeEntRes.data) {
    return {
      status: "active",
      source: "event_bundle",
      inviteUrl: await resolveMembershipGroupInvite(),
      activationKey: `event:${activeEntRes.data.order_id}`,
    };
  }

  if (pendingTxRes.data || pendingEntRes.data) {
    return {
      status: "pending",
      inviteUrl: null,
      message: "Pembayaran sedang diperiksa",
    };
  }

  return null;
}

/**
 * WA-01: Mencatat waktu klik tombol Gabung Grup WA secara terpisah dari status keanggotaan grup.
 * Klik tidak otomatis menandai member sudah bergabung di grup.
 */
export async function recordMembershipInviteClickAction(
  activationKey?: string | null
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false };

  const supabaseAdmin = createServiceRoleClient();
  const nowIso = new Date().toISOString();

  let query = supabaseAdmin
    .from("membership_wa_deliveries")
    .update({ invite_clicked_at: nowIso, updated_at: nowIso })
    .eq("member_id", user.id)
    .eq("channel", "member_whatsapp");

  if (activationKey) {
    query = query.eq("activation_key", activationKey);
  }

  await query;
  return { success: true };
}

/**
 * WA-02: Aksi admin mengirim ulang undangan WA untuk aktivasi yang gagal / perlu tindak lanjut.
 */
export async function retryMembershipWaDeliveryAction(deliveryId: string) {
  const hasAccess = await checkPermission("confirmation", "edit");
  if (!hasAccess) {
    return { success: false, error: "Akses ditolak." };
  }

  const supabaseAdmin = createServiceRoleClient();
  const { data: row } = await supabaseAdmin
    .from("membership_wa_deliveries")
    .select(
      "id, activation_key, member_id, recipient, wa_opt_in, attempts, max_attempts, members:member_id(full_name, whatsapp_number)"
    )
    .eq("id", deliveryId)
    .eq("channel", "member_whatsapp")
    .maybeSingle();

  if (!row) {
    return { success: false, error: "Data antrean pengiriman tidak ditemukan." };
  }

  const memberObj = Array.isArray(row.members) ? row.members[0] : row.members;
  const memberName =
    (memberObj as { full_name?: string } | null)?.full_name || "Kreator";
  const rawWa =
    row.recipient ||
    (memberObj as { whatsapp_number?: string } | null)?.whatsapp_number ||
    "";

  const inviteUrl = await resolveMembershipGroupInvite();
  const check = evaluateWhatsAppInvitePreconditions({
    whatsappNumber: rawWa,
    waOptIn: true, // admin mengirim ulang atas permintaan / tindak lanjut eksplisit
    inviteUrl,
    hasOfficialProvider: hasConfiguredWhatsAppProvider(),
  });

  const nowIso = new Date().toISOString();
  const nextAttempts = (row.attempts || 0) + 1;

  if (!check.canSend || !check.normalizedWa || !inviteUrl) {
    await supabaseAdmin
      .from("membership_wa_deliveries")
      .update({
        status: check.status || "needs_followup",
        attempts: nextAttempts,
        last_error: check.reason || "Prasyarat pengiriman belum terpenuhi.",
        updated_at: nowIso,
      })
      .eq("id", row.id);

    revalidatePath("/admin/payment");
    return { success: false, error: check.reason || "Gagal mengirim ulang WA." };
  }

  const sent = await sendMemberWhatsAppInvite({
    normalizedWa: check.normalizedWa,
    memberName,
    inviteUrl,
  });

  await supabaseAdmin
    .from("membership_wa_deliveries")
    .update({
      recipient: check.normalizedWa,
      status: sent.ok ? "sent" : sent.status,
      attempts: nextAttempts,
      provider_message_id: sent.messageId,
      last_error: sent.error,
      sent_at: sent.ok ? nowIso : null,
      updated_at: nowIso,
    })
    .eq("id", row.id);

  revalidatePath("/admin/payment");
  return sent.ok
    ? { success: true }
    : { success: false, error: sent.error || "Pengiriman ulang WA gagal." };
}

/**
 * WA-02: Konfirmasi eksplisit admin bahwa member sudah benar-benar bergabung ke grup WA.
 */
export async function confirmMemberGroupJoinedAction(
  deliveryId: string,
  note?: string
) {
  const hasAccess = await checkPermission("confirmation", "edit");
  if (!hasAccess) {
    return { success: false, error: "Akses ditolak." };
  }

  const supabaseUser = await createClient();
  const {
    data: { user },
  } = await supabaseUser.auth.getUser();

  const supabaseAdmin = createServiceRoleClient();
  const nowIso = new Date().toISOString();

  const { error } = await supabaseAdmin
    .from("membership_wa_deliveries")
    .update({
      group_joined_status: "confirmed_by_admin",
      group_joined_confirmed_by: user?.id || null,
      group_joined_confirmed_at: nowIso,
      group_joined_note: note?.trim() || "Dikonfirmasi oleh admin",
      updated_at: nowIso,
    })
    .eq("id", deliveryId);

  if (error) {
    return { success: false, error: "Gagal memperbarui status keanggotaan grup." };
  }

  revalidatePath("/admin/payment");
  return { success: true };
}
