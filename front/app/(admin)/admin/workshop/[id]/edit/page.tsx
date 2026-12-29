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

  const [eventRes, regRes, paRes, ticketRes, mentorsRes, venuesRes] =
    await Promise.all([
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
      supabase
        .from("members")
        .select("id, full_name, avatar_url, occupation, description")
        .eq("is_mentor", true)
        .order("full_name", { ascending: true }),
      supabase
        .from("venues")
        .select("id, name, address, use_count, last_used_at")
        .order("use_count", { ascending: false })
        .order("last_used_at", { ascending: false, nullsFirst: false })
        .order("name", { ascending: true }),
    ]);

  if (!eventRes.data || !regRes.data) return notFound();
  if (mentorsRes.error) throw new Error("Gagal memuat daftar mentor.");

  const mentors = (mentorsRes.data || []).map((m) => ({
    id: String(m.id),
    full_name: String(m.full_name || ""),
    avatar_url: typeof m.avatar_url === "string" ? m.avatar_url : null,
    occupation: typeof m.occupation === "string" ? m.occupation : null,
    description: typeof m.description === "string" ? m.description : null,
  }));

  const venues = (venuesRes.data || []).map((v) => ({
    id: String(v.id),
    name: String(v.name || ""),
    address: typeof v.address === "string" ? v.address : "",
    use_count: typeof v.use_count === "number" ? v.use_count : 0,
  }));

  return (
    <WorkshopForm
      mode="edit"
      initialEvent={eventRes.data}
      initialSettings={regRes.data}
      initialPrivateAccess={paRes.data}
      initialTicketTypes={ticketRes.data || []}
      mentors={mentors}
      venues={venues}
    />
  );
}
