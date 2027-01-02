import React from "react";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import WorkshopListClient, { type WorkshopListItem } from "./WorkshopListClient";
import type { WorkshopParticipantPreview } from "./WorkshopParticipantsModal";

export const dynamic = "force-dynamic";

export default async function WorkshopListPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: member } = await supabase
    .from("members")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!member || member.role !== "admin") {
    redirect("/myprofile");
  }

  const [
    { data: settingsRows },
    { data: ticketsRows },
    { data: regsRows },
    { data: ordersRows },
    paginationLimit,
  ] = await Promise.all([
    supabase
      .from("event_registration_settings")
      .select(
        "event_id, slug, delivery_mode, status, includes_membership, allow_public_checkout, poster_url, summary, support_contact, speakers, options, events!inner(id, title, event_type, event_date, start_time, end_time, location, capacity, is_published, created_at)"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("event_ticket_types")
      .select("id, event_id, name, price")
      .is("archived_at", null),
    supabase
      .from("event_registrations")
      .select(
        "id, event_id, ticket_type_id, full_name, email_normalized, whatsapp_normalized, status"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("event_orders")
      .select("registration_id, status, total_amount"),
    import("@/lib/actions/settings-actions").then((m) =>
      m.getPaginationLimitSettingAction()
    ),
  ]);

  const pricesByEvent = new Map<string, number[]>();
  const ticketNameById = new Map<string, string>();
  for (const t of ticketsRows || []) {
    ticketNameById.set(String(t.id), String(t.name || "Umum"));
    const list = pricesByEvent.get(t.event_id) || [];
    list.push(Number(t.price) || 0);
    pricesByEvent.set(t.event_id, list);
  }

  const orderByRegId = new Map<
    string,
    { status: string | null; total_amount: number }
  >();
  for (const o of ordersRows || []) {
    orderByRegId.set(String(o.registration_id), {
      status: o.status ? String(o.status) : null,
      total_amount: Number(o.total_amount) || 0,
    });
  }

  const confirmedByEvent = new Map<string, number>();
  const participantsByEvent = new Map<string, WorkshopParticipantPreview[]>();
  for (const r of regsRows || []) {
    const eventId = String(r.event_id);
    const regId = String(r.id);
    if (r.status === "confirmed") {
      confirmedByEvent.set(eventId, (confirmedByEvent.get(eventId) || 0) + 1);
    }
    const ord = orderByRegId.get(regId);
    const list = participantsByEvent.get(eventId) || [];
    list.push({
      id: regId,
      full_name: String(r.full_name || "Peserta"),
      email: String(r.email_normalized || ""),
      whatsapp: String(r.whatsapp_normalized || ""),
      ticket_name: ticketNameById.get(String(r.ticket_type_id)) || "Tiket",
      status: String(r.status || "pending"),
      order_status: ord?.status || null,
      total_amount: ord?.total_amount || 0,
    });
    participantsByEvent.set(eventId, list);
  }

  const items: WorkshopListItem[] = (settingsRows || []).map(
    (row: Record<string, unknown>) => {
      const rawEv = Array.isArray(row.events) ? row.events[0] : row.events;
      const ev = rawEv as Record<string, unknown>;
      const eventId = String(row.event_id);
      const prices = pricesByEvent.get(eventId) || [];
      const workshopOpts = (
        row.options as
          | {
              workshop?: {
                unlimitedQuota?: boolean;
                paymentMode?: "mayar" | "manual";
                priceTbd?: boolean;
                manualContactName?: string | null;
                manualContactWhatsapp?: string | null;
              };
            }
          | null
          | undefined
      )?.workshop;
      return {
        id: String(ev.id),
        title: String(ev.title || ""),
        event_type: String(ev.event_type || "workshop"),
        event_date: String(ev.event_date || ""),
        start_time: String(ev.start_time || ""),
        end_time: String(ev.end_time || ""),
        location: String(ev.location || ""),
        capacity: Number(ev.capacity) || 0,
        slug: String(row.slug || ""),
        delivery_mode: row.delivery_mode === "online" ? "online" : "offline",
        status: String(row.status || "draft"),
        includes_membership: Boolean(row.includes_membership),
        allow_public_checkout: Boolean(row.allow_public_checkout),
        poster_url: typeof row.poster_url === "string" ? row.poster_url : null,
        summary: typeof row.summary === "string" ? row.summary : null,
        support_contact:
          typeof row.support_contact === "string" ? row.support_contact : null,
        speakers: Array.isArray(row.speakers)
          ? (row.speakers as WorkshopListItem["speakers"])
          : [],
        unlimited_quota: Boolean(workshopOpts?.unlimitedQuota),
        payment_mode:
          workshopOpts?.paymentMode === "manual" ? "manual" : "mayar",
        price_tbd: Boolean(workshopOpts?.priceTbd),
        manual_contact_name: workshopOpts?.manualContactName || null,
        manual_contact_whatsapp: workshopOpts?.manualContactWhatsapp || null,
        ticket_count: prices.length,
        min_price: prices.length > 0 ? Math.min(...prices) : null,
        confirmed_count: confirmedByEvent.get(eventId) || 0,
        participants: participantsByEvent.get(eventId) || [],
      };
    }
  );

  return (
    <WorkshopListClient
      initialItems={items}
      paginationLimit={paginationLimit}
    />
  );
}
