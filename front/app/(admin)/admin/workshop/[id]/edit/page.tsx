import React from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { checkPermission } from "@/lib/check-permission";
import WorkshopForm from "../../WorkshopForm";

export const dynamic = "force-dynamic";

export default async function WorkshopEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }> | { id: string };
  searchParams?:
    | Promise<{ intent?: string; missing?: string; msg?: string; errors?: string }>
    | { intent?: string; missing?: string; msg?: string; errors?: string };
}) {
  const { id: eventId } = await params;
  const sp = searchParams ? await searchParams : {};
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

  const initialFieldErrors: Record<string, string> = {};
  if (typeof sp.errors === "string" && sp.errors) {
    try {
      const parsed = JSON.parse(sp.errors);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (
            item &&
            typeof item.field === "string" &&
            typeof item.message === "string" &&
            !initialFieldErrors[item.field]
          ) {
            initialFieldErrors[item.field] = item.message;
          }
        }
      }
    } catch {
      // Abaikan query errors yang tidak valid
    }
  }
  if (
    typeof sp.missing === "string" &&
    sp.missing &&
    typeof sp.msg === "string" &&
    sp.msg &&
    !initialFieldErrors[sp.missing]
  ) {
    initialFieldErrors[sp.missing] = sp.msg;
  }

  return (
    <WorkshopForm
      mode="edit"
      publishIntent={sp.intent === "publish"}
      initialMissingField={typeof sp.missing === "string" ? sp.missing : null}
      initialMissingMessage={
        typeof sp.msg === "string"
          ? sp.msg
          : Object.values(initialFieldErrors)[0] || null
      }
      initialFieldErrors={initialFieldErrors}
      initialEvent={eventRes.data}
      initialSettings={regRes.data}
      initialPrivateAccess={paRes.data}
      initialTicketTypes={ticketRes.data || []}
      mentors={mentors}
      venues={venues}
    />
  );
}
