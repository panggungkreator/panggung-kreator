import React from "react";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import WorkshopListClient, { type WorkshopListItem } from "./WorkshopListClient";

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

  const [{ data: settingsRows }, { data: ticketsRows }, { data: regsRows }, paginationLimit] =
    await Promise.all([
      supabase
        .from("event_registration_settings")
        .select(
          "event_id, slug, delivery_mode, status, includes_membership, allow_public_checkout, events!inner(id, title, event_type, event_date, start_time, end_time, location, capacity, is_published, created_at)"
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("event_ticket_types")
        .select("event_id, price")
        .is("archived_at", null),
      supabase
        .from("event_registrations")
        .select("event_id, status"),
      import("@/lib/actions/settings-actions").then((m) =>
        m.getPaginationLimitSettingAction()
      ),
    ]);

  const pricesByEvent = new Map<string, number[]>();
  for (const t of ticketsRows || []) {
    const list = pricesByEvent.get(t.event_id) || [];
    list.push(Number(t.price) || 0);
    pricesByEvent.set(t.event_id, list);
  }

  const confirmedByEvent = new Map<string, number>();
  for (const r of regsRows || []) {
    if (r.status === "confirmed") {
      confirmedByEvent.set(r.event_id, (confirmedByEvent.get(r.event_id) || 0) + 1);
    }
  }

  const items: WorkshopListItem[] = (settingsRows || []).map(
    (row: Record<string, unknown>) => {
      const rawEv = Array.isArray(row.events) ? row.events[0] : row.events;
      const ev = rawEv as Record<string, unknown>;
      const eventId = String(row.event_id);
      const prices = pricesByEvent.get(eventId) || [];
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
        ticket_count: prices.length,
        min_price: prices.length > 0 ? Math.min(...prices) : null,
        confirmed_count: confirmedByEvent.get(eventId) || 0,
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
