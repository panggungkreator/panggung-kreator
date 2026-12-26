import React from "react";
import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import AcaraDetailClient from "./AcaraDetailClient";
import { checkPermission, getPermissionMap } from "@/lib/check-permission";
import { isDedicatedAdmin } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AcaraDetailPage({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const { id: eventId } = await params;
  if (!eventId) return notFound();

  // ═══ LAYER 1: PAGE GUARD ═══
  await checkPermission("acara", "view", "page");

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch admin role to get permission map
  const { data: adminRole } = await supabase
    .from("admin_roles")
    .select("id, status")
    .eq("member_id", user.id)
    .maybeSingle();

  let permMap: Record<string, string[]> = {};
  if (adminRole && adminRole.status === "active") {
    permMap = await getPermissionMap(adminRole.id);
  } else {
    permMap = await getPermissionMap();
  }

  // Verify that the user is an admin
  const { data: member } = await supabase
    .from("members")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!member || member.role !== "admin") {
    redirect("/myprofile");
  }

  // Fetch event details, event attendances, and members list in parallel
  const [eventResponse, attendancesResponse, membersResponse, adminRolesResponse] = await Promise.all([
    supabase
      .from("events")
      .select("*")
      .eq("id", eventId)
      .single(),
    supabase
      .from("attendances")
      .select(`
        id,
        event_id,
        member_id,
        is_present,
        scan_method,
        scanned_at,
        created_at,
        members (
          full_name,
          whatsapp_number
        )
      `)
      .eq("event_id", eventId),
    supabase
      .from("members")
      .select("id, full_name, stage_name, username, email, whatsapp_number, role, payment_status")
      .order("full_name", { ascending: true }),
    supabase
      .from("admin_roles")
      .select("member_id")
  ]);

  const event = eventResponse.data;
  const rawAttendances = attendancesResponse.data || [];
  const rawMembers = membersResponse.data || [];
  const adminRoles = adminRolesResponse.data || [];
  
  const adminMemberIds = new Set(adminRoles.map((r: any) => r.member_id));

  // Sertakan semua member aktif/berbayar serta member yang diangkat menjadi admin, KECUALI adminpangkreas
  const members = rawMembers
    .filter((m: any) => {
      if (isDedicatedAdmin(m.username) || isDedicatedAdmin(m.email)) return false;
      return m.payment_status === "paid" || m.role === "admin" || adminMemberIds.has(m.id);
    })
    .map((m: any) => ({
      id: m.id,
      full_name: m.full_name || "Tanpa Nama",
      stage_name: m.stage_name || "",
      whatsapp_number: m.whatsapp_number || "",
      role: (m.role === "admin" || adminMemberIds.has(m.id)) ? "admin" : "member",
    }));

  if (!event) {
    return notFound();
  }

  // Format attendance list for typescript safety
  const formattedAttendances = rawAttendances.map((att: any) => ({
    id: att.id,
    event_id: att.event_id,
    member_id: att.member_id,
    is_present: att.is_present ?? false,
    scan_method: att.scan_method || "manual",
    scanned_at: att.scanned_at || att.created_at,
    member_name: att.members?.full_name || "MEMBER TERHAPUS",
    member_wa: att.members?.whatsapp_number || "",
  }));

  // Format event detail
  const formattedEvent = {
    id: event.id,
    title: event.title,
    description: event.description || "",
    event_type: event.event_type || "lainnya",
    event_date: event.event_date,
    start_time: event.start_time || "",
    end_time: event.end_time || "",
    location: event.location || "",
    capacity: event.capacity || 0,
    is_published: event.is_published ?? false,
  };

  // Fetch associated gallery album
  let gallery = null;
  try {
    const { data: gData } = await supabase
      .from("gallery_albums")
      .select("id, hero_image_url, album_link, is_published, description")
      .eq("event_id", eventId)
      .maybeSingle();

    if (gData) {
      gallery = gData;
    } else if (event?.title) {
      const { data: titleGData } = await supabase
        .from("gallery_albums")
        .select("id, hero_image_url, album_link, is_published, description")
        .ilike("title", event.title.trim())
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      gallery = titleGData || null;
    }
  } catch (gErr) {
    console.warn("Notice: Gagal mengambil data galeri untuk acara:", gErr);
  }

  // Fetch associated registration settings & ticketed participants (if ticketed)
  let ticketedSummary = null;
  let ticketedParticipants: Array<{
    registrationId: string;
    orderId: string | null;
    orderReference: string | null;
    fullName: string;
    email: string;
    whatsapp: string;
    ticketName: string;
    registrationMode: string;
    registrationStatus: string;
    orderStatus: string | null;
    totalAmount: number;
    refundAmount: number;
    reviewReason: string | null;
    ticketCode: string | null;
    membershipStatus: string | null;
    checkedInAt: string | null;
  }> = [];

  try {
    const [regRes, ticketsRes] = await Promise.all([
      supabase
        .from("event_registration_settings")
        .select("slug, delivery_mode, status, cancel_reason, includes_membership, allow_public_checkout")
        .eq("event_id", eventId)
        .maybeSingle(),
      supabase
        .from("event_ticket_types")
        .select("id, name, price")
        .eq("event_id", eventId)
        .is("archived_at", null),
    ]);

    if (regRes.data) {
      const ticketMap = new Map<string, string>(
        (ticketsRes.data || []).map((t: { id: string; name: string }) => [t.id, t.name])
      );
      const prices = (ticketsRes.data || []).map((t: { price: number }) => t.price);
      ticketedSummary = {
        slug: regRes.data.slug,
        delivery_mode: regRes.data.delivery_mode,
        status: regRes.data.status,
        cancel_reason: regRes.data.cancel_reason,
        includes_membership: Boolean(regRes.data.includes_membership),
        allow_public_checkout: Boolean(regRes.data.allow_public_checkout),
        ticket_count: prices.length,
        min_price: prices.length > 0 ? Math.min(...prices) : null,
      };

      const [{ data: regs }, { data: orders }, { data: entitlements }, { data: checkins }] =
        await Promise.all([
          supabase
            .from("event_registrations")
            .select("id, ticket_type_id, full_name, email_normalized, whatsapp_normalized, registration_mode, status")
            .eq("event_id", eventId)
            .order("created_at", { ascending: false }),
          supabase
            .from("event_orders")
            .select("id, registration_id, order_reference, status, total_amount, refund_amount, review_reason")
            .eq("event_id", eventId),
          supabase
            .from("event_entitlements")
            .select("registration_id, entitlement_type, status, ticket_code"),
          supabase
            .from("event_checkins")
            .select("registration_id, checked_in_at")
            .eq("event_id", eventId),
        ]);

      const orderByReg = new Map<string, any>();
      for (const o of orders || []) orderByReg.set(o.registration_id, o);
      const checkinByReg = new Map<string, string>();
      for (const c of checkins || []) checkinByReg.set(c.registration_id, c.checked_in_at);

      const ticketCodeByReg = new Map<string, string>();
      const memberStatusByReg = new Map<string, string>();
      for (const ent of entitlements || []) {
        if (ent.entitlement_type === "ticket" && ent.ticket_code) {
          ticketCodeByReg.set(ent.registration_id, ent.ticket_code);
        }
        if (ent.entitlement_type === "membership") {
          memberStatusByReg.set(ent.registration_id, ent.status);
        }
      }

      ticketedParticipants = (regs || []).map((r: any) => {
        const ord = orderByReg.get(r.id);
        return {
          registrationId: r.id,
          orderId: ord?.id || null,
          orderReference: ord?.order_reference || null,
          fullName: r.full_name,
          email: r.email_normalized,
          whatsapp: r.whatsapp_normalized,
          ticketName: ticketMap.get(r.ticket_type_id) || "Tiket",
          registrationMode: r.registration_mode,
          registrationStatus: r.status,
          orderStatus: ord?.status || null,
          totalAmount: Number(ord?.total_amount) || 0,
          refundAmount: Number(ord?.refund_amount) || 0,
          reviewReason: ord?.review_reason || null,
          ticketCode: ticketCodeByReg.get(r.id) || null,
          membershipStatus: memberStatusByReg.get(r.id) || null,
          checkedInAt: checkinByReg.get(r.id) || null,
        };
      });
    }
  } catch (regErr) {
    console.warn("Notice: Gagal mengambil ringkasan pendaftaran acara:", regErr);
  }

  return (
    <AcaraDetailClient
      event={formattedEvent}
      gallery={gallery}
      initialAttendances={formattedAttendances}
      members={members}
      permMap={permMap}
      ticketedSettings={ticketedSummary}
      ticketedParticipants={ticketedParticipants}
    />
  );
}
