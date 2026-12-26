"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { checkPermission } from "@/lib/check-permission";

/**
 * AC-04.2: Check-in peserta kelas/workshop (manual atau QR).
 * - Hanya untuk pendaftaran berstatus `confirmed` pada `eventId` terkait.
 * - Idempoten: scan/klik kedua tidak menggandakan kehadiran.
 * - Tidak pernah menulis ke tabel `attendances` Open Mic lama.
 */
export async function checkinEventParticipantAction(
  eventId: string,
  registrationId: string,
  method: "manual" | "qr" = "manual"
) {
  const hasAccess = await checkPermission("acara", "edit");
  if (!hasAccess) {
    return {
      success: false,
      error: "Akses ditolak: Anda tidak memiliki izin untuk melakukan check-in.",
    };
  }

  const supabaseUser = await createClient();
  const {
    data: { user },
  } = await supabaseUser.auth.getUser();

  const supabaseAdmin = createServiceRoleClient();

  const { data: reg } = await supabaseAdmin
    .from("event_registrations")
    .select("id, event_id, status, full_name")
    .eq("id", registrationId)
    .maybeSingle();

  if (!reg) {
    return { success: false, error: "Data pendaftaran tidak ditemukan." };
  }
  if (reg.event_id !== eventId) {
    return {
      success: false,
      error: "Tiket ini bukan milik acara yang sedang dibuka.",
    };
  }
  if (reg.status !== "confirmed") {
    return {
      success: false,
      error: `Peserta belum terkonfirmasi (status saat ini: ${reg.status}).`,
    };
  }

  const { data: existing } = await supabaseAdmin
    .from("event_checkins")
    .select("id, checked_in_at")
    .eq("registration_id", registrationId)
    .maybeSingle();

  if (existing) {
    return {
      success: true,
      alreadyCheckedIn: true,
      checkedInAt: existing.checked_in_at as string,
      message: `${reg.full_name} sudah tercatat hadir sebelumnya.`,
    };
  }

  const { data: inserted, error: insErr } = await supabaseAdmin
    .from("event_checkins")
    .insert([
      {
        registration_id: registrationId,
        event_id: eventId,
        checked_in_by: user?.id || null,
        method,
      },
    ])
    .select("checked_in_at")
    .single();

  if (insErr) {
    console.error("[checkinEventParticipantAction]", insErr);
    return { success: false, error: "Gagal mencatat check-in peserta." };
  }

  revalidatePath(`/admin/acara/${eventId}`);
  revalidatePath(`/admin/workshop/${eventId}`);
  return {
    success: true,
    alreadyCheckedIn: false,
    checkedInAt: inserted.checked_in_at as string,
    message: `${reg.full_name} berhasil di-check-in.`,
  };
}
