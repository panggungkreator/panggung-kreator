import React from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { checkPermission } from "@/lib/check-permission";
import WorkshopForm from "../../WorkshopForm";

export const dynamic = "force-dynamic";

export default async function WorkshopEditPage({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const { id: eventId } = await params;
  if (!eventId) return notFound();

  await checkPermission("acara", "edit", "page");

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
  if (!member || member.role !== "admin") redirect("/myprofile");

  const [eventRes, regRes, paRes, ticketRes] = await Promise.all([
    supabase.from("events").select("*").eq("id", eventId).maybeSingle(),
    supabase
      .from("event_registration_settings")
      .select("*")
      .eq("event_id", eventId)
      .maybeSingle(),
    supabase
      .from("event_private_access")
      .select("*")
      .eq("event_id", eventId)
      .maybeSingle(),
    supabase
      .from("event_ticket_types")
      .select("*")
      .eq("event_id", eventId)
      .is("archived_at", null)
      .order("sort_order", { ascending: true }),
  ]);

  if (!eventRes.data || !regRes.data) return notFound();

  return (
    <WorkshopForm
      mode="edit"
      initialEvent={eventRes.data}
      initialSettings={regRes.data}
      initialPrivateAccess={paRes.data}
      initialTicketTypes={ticketRes.data || []}
    />
  );
}
