import React from "react";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { redirect } from "next/navigation";
import FeedbackClient, { FeedbackItem } from "./FeedbackClient";
import { getPaginationLimitSettingAction } from "@/lib/actions/settings-actions";

export const dynamic = "force-dynamic";

export default async function AdminFeedbackPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: member } = await supabase
    .from("members")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!member || member.role !== "admin") {
    redirect("/myprofile");
  }

  const serviceClient = createServiceRoleClient();

  const [feedbacksRes, paginationLimit] = await Promise.all([
    serviceClient
      .from("feedbacks")
      .select("id, is_anonymous, sender_name, kritik, saran, ide, created_at")
      .order("created_at", { ascending: false }),
    getPaginationLimitSettingAction(),
  ]);

  const initialFeedbacks: FeedbackItem[] = (feedbacksRes.data || []).map((row) => ({
    id: row.id,
    is_anonymous: Boolean(row.is_anonymous),
    sender_name: row.sender_name || "Anonymous",
    kritik: row.kritik || null,
    saran: row.saran || null,
    ide: row.ide || null,
    created_at: row.created_at,
  }));

  return (
    <FeedbackClient
      initialFeedbacks={initialFeedbacks}
      paginationLimit={paginationLimit}
    />
  );
}
