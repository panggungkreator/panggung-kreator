import { PUBLIC_SITE_URL } from "@/lib/utils/url";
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

  const configuredSiteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "";

  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "";
  const isProdRootDomain =
    rootDomain && !rootDomain.includes("localhost") && !rootDomain.includes("127.0.0.1");

  let feedbackFormUrl = "/form/feedback";
  if (configuredSiteUrl) {
    feedbackFormUrl = `${configuredSiteUrl.replace(/\/+$/, "")}/form/feedback`;
  } else if (process.env.NODE_ENV === "production") {
    feedbackFormUrl = new URL("/form/feedback", isProdRootDomain ? `https://${rootDomain}` : PUBLIC_SITE_URL).href;
  }

  return (
    <FeedbackClient
      initialFeedbacks={initialFeedbacks}
      paginationLimit={paginationLimit}
      feedbackFormUrl={feedbackFormUrl}
    />
  );
}
