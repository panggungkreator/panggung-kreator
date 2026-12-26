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

  const { data: member } = await supabase
    .from("members")
    .select("role")
    .eq("id", user.id)
    .single();
  if (!member || member.role !== "admin") redirect("/myprofile");

  return <WorkshopForm mode="create" />;
}
