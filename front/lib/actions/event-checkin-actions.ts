"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { checkPermission } from "@/lib/check-permission";
import { isActiveTicket, isWorkshopTicketCode } from "@/lib/events/workshop-ticket";

async function recordCheckin(eventId: string, input: { registrationId: string } | { ticketCode: string }) {
  if (!(await checkPermission("acara", "edit"))) {
    return { success: false, error: "Anda tidak memiliki izin check-in acara." };
  }

  const supabaseUser = await createClient();
  const { data: { user } } = await supabaseUser.auth.getUser();
  if (!user) return { success: false, error: "Sesi petugas tidak ditemukan atau kedaluwarsa." };

  const method = "ticketCode" in input ? "qr" : "manual";
  if (!eventId || ("ticketCode" in input && !isWorkshopTicketCode(input.ticketCode))) {
    return { success: false, error: "Kode tiket tidak valid." };
  }

  const client = createServiceRoleClient();
  const ticketQuery = client.from("event_entitlements")
    .select("registration_id, order_id, status, ticket_code")
    .eq("entitlement_type", "ticket");
  const { data: entitlement, error: entitlementError } = await ("ticketCode" in input
    ? ticketQuery.eq("ticket_code", input.ticketCode)
    : ticketQuery.eq("registration_id", input.registrationId)
  ).maybeSingle();
  if (entitlementError || !entitlement) {
    return { success: false, error: "Tiket tidak ditemukan." };
  }

  const [
    { data: reg, error: registrationError },
    { data: order, error: orderError },
    { data: settings, error: settingsError },
  ] = await Promise.all([
    client.from("event_registrations").select("id, status, full_name")
      .eq("id", entitlement.registration_id).eq("event_id", eventId).maybeSingle(),
    client.from("event_orders").select("status")
      .eq("id", entitlement.order_id).eq("registration_id", entitlement.registration_id)
      .eq("event_id", eventId).maybeSingle(),
    client.from("event_registration_settings").select("status").eq("event_id", eventId).maybeSingle(),
  ]);
  if (registrationError || orderError || settingsError) {
    return { success: false, error: "Status tiket belum dapat diperiksa." };
  }
  if (!reg || !order) {
    return { success: false, error: "Tiket ini bukan milik acara yang sedang dibuka." };
  }
  if (!isActiveTicket(order.status, reg.status, entitlement.status, settings?.status, entitlement.ticket_code)) {
    return { success: false, error: "Tiket ini tidak aktif." };
  }

  const { data: inserted, error } = await client.from("event_checkins")
    .insert([{ registration_id: reg.id, event_id: eventId, checked_in_by: user.id, method }])
    .select("checked_in_at")
    .single();
  if (error?.code === "23505") {
    const { data: existing } = await client.from("event_checkins")
      .select("checked_in_at")
      .eq("registration_id", reg.id).eq("event_id", eventId).maybeSingle();
    if (existing) {
      return {
        success: true,
        alreadyCheckedIn: true,
        checkedInAt: existing.checked_in_at as string,
        message: `${reg.full_name} sudah tercatat hadir.`,
      };
    }
  }
  if (error || !inserted) {
    console.error("[recordCheckin] Gagal mencatat check-in:", error);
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

export async function checkinEventParticipantAction(eventId: string, registrationId: string) {
  return recordCheckin(eventId, { registrationId });
}

export async function checkinTicketCodeAction(
  eventId: string,
  code: string,
): Promise<Awaited<ReturnType<typeof checkinEventParticipantAction>>> {
  return recordCheckin(eventId, { ticketCode: code });
}
