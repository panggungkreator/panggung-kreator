import React from "react";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import {
  getPublicEventBySlug,
  resolvePublicRegistrationState,
} from "@/lib/events/public-catalog";
import { createClient } from "@/lib/supabase/server";
import {
  getPaymentFeeSettingsAction,
  getPublicPagesVisibilitySettingsAction,
} from "@/lib/actions/settings-actions";
import { PageUnavailableNotice } from "@/components/community/PageUnavailableNotice";
import { WorkshopCheckoutClient } from "./WorkshopCheckoutClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }> | { slug: string };
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await getPublicEventBySlug(slug);
  if (!event) {
    return { title: "Pendaftaran Workshop | Panggung Kreator" };
  }
  return {
    title: `Daftar ${event.title} | Panggung Kreator`,
    description: `Formulir pendaftaran untuk ${event.title} di Panggung Kreator.`,
  };
}

export default async function WorkshopCheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }> | { slug: string };
  searchParams?: Promise<{ ticket?: string }> | { ticket?: string };
}) {
  const visibility = await getPublicPagesVisibilitySettingsAction();
  if (!visibility.page_acara_enabled) {
    return <PageUnavailableNotice pageTitle="Pendaftaran Acara" />;
  }

  const { slug } = await params;
  const resolvedSearch = searchParams ? await searchParams : {};
  const initialSelectedTicketId =
    typeof resolvedSearch?.ticket === "string"
      ? resolvedSearch.ticket
      : undefined;

  const [event, globalFeeSettings] = await Promise.all([
    getPublicEventBySlug(slug),
    getPaymentFeeSettingsAction(),
  ]);
  if (!event) return notFound();

  const regState = resolvePublicRegistrationState({
    status: event.status,
    allow_public_checkout: event.allowPublicCheckout,
    registration_opens_at: event.registrationOpensAt,
    registration_closes_at: event.registrationClosesAt,
  });

  if (!regState.canRegister || event.paymentMode === "manual") {
    redirect(`/acara/${event.slug}`);
  }

  let currentMember: {
    id: string;
    full_name: string;
    email: string;
    whatsapp_number: string;
  } | null = null;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data: m } = await supabase
        .from("members")
        .select("id, full_name, email, whatsapp_number")
        .eq("id", user.id)
        .maybeSingle();
      if (m) {
        currentMember = {
          id: m.id,
          full_name: m.full_name || "",
          email: m.email || user.email || "",
          whatsapp_number: m.whatsapp_number || "",
        };
      }
    }
  } catch {
    // Abaikan error sesi pada halaman publik
  }

  return (
    <WorkshopCheckoutClient
      event={event}
      currentMember={currentMember}
      initialSelectedTicketId={initialSelectedTicketId}
      globalFeeSettings={globalFeeSettings}
    />
  );
}
