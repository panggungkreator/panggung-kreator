import React from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { checkPermission } from "@/lib/check-permission";
import WorkshopForm from "../WorkshopForm";

export const dynamic = "force-dynamic";

export default async function WorkshopCreatePage() {
  await checkPermission("acara", "create", "page");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: member }, mentorsRes, { data: venuesRaw }] =
    await Promise.all([
      supabase
        .from("members")
        .select("role")
        .eq("id", user.id)
        .single(),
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
  if (!member || member.role !== "admin") redirect("/myprofile");
  if (mentorsRes.error) throw new Error("Gagal memuat daftar mentor.");

  const mentors = (mentorsRes.data || []).map((m) => ({
    id: String(m.id),
    full_name: String(m.full_name || ""),
    avatar_url: typeof m.avatar_url === "string" ? m.avatar_url : null,
    occupation: typeof m.occupation === "string" ? m.occupation : null,
    description: typeof m.description === "string" ? m.description : null,
  }));

  const venues = (venuesRaw || []).map((v) => ({
    id: String(v.id),
    name: String(v.name || ""),
    address: typeof v.address === "string" ? v.address : "",
    use_count: typeof v.use_count === "number" ? v.use_count : 0,
  }));

  return <WorkshopForm mode="create" mentors={mentors} venues={venues} />;
}
