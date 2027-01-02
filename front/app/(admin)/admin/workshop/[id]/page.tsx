import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Calendar, MapPin, Globe, Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { checkPermission } from "@/lib/check-permission";
import { TicketedEventControls } from "../../acara/[id]/TicketedEventControls";
import {
  EventParticipants,
  type EventParticipantRow,
} from "../../acara/[id]/EventParticipants";

export const dynamic = "force-dynamic";

export default async function WorkshopDetailPage({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const { id: eventId } = await params;
  if (!eventId) return notFound();

  await checkPermission("acara", "view", "page");
  const canEdit = await checkPermission("acara", "edit");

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

  const [eventRes, regRes, ticketsRes, regsRes, ordersRes, entitlementsRes, checkinsRes] =
    await Promise.all([
      supabase.from("events").select("*").eq("id", eventId).maybeSingle(),
      supabase
        .from("event_registration_settings")
        .select("*")
        .eq("event_id", eventId)
        .maybeSingle(),
      supabase
        .from("event_ticket_types")
        .select("id, name, price")
        .eq("event_id", eventId)
        .is("archived_at", null),
      supabase
        .from("event_registrations")
        .select(
          "id, ticket_type_id, full_name, email_normalized, whatsapp_normalized, registration_mode, status"
        )
        .eq("event_id", eventId)
        .order("created_at", { ascending: false }),
      supabase
        .from("event_orders")
        .select(
          "id, registration_id, order_reference, status, total_amount, refund_amount, review_reason"
        )
        .eq("event_id", eventId),
      supabase
        .from("event_entitlements")
        .select("registration_id, entitlement_type, status, ticket_code"),
      supabase
        .from("event_checkins")
        .select("registration_id, checked_in_at")
        .eq("event_id", eventId),
    ]);

  const ev = eventRes.data;
  const st = regRes.data;
  if (!ev || !st) return notFound();

  const ticketMap = new Map<string, string>(
    (ticketsRes.data || []).map((t: { id: string; name: string }) => [t.id, t.name])
  );
  const prices = (ticketsRes.data || []).map((t: { price: number }) => t.price);

  interface OrderRow {
    id: string;
    registration_id: string;
    order_reference: string | null;
    status: string | null;
    total_amount: number | null;
    refund_amount: number | null;
    review_reason: string | null;
  }

  interface RegRow {
    id: string;
    ticket_type_id: string;
    full_name: string;
    email_normalized: string;
    whatsapp_normalized: string;
    registration_mode: string;
    status: string;
  }

  const orderByReg = new Map<string, OrderRow>();
  for (const o of (ordersRes.data || []) as OrderRow[]) {
    orderByReg.set(o.registration_id, o);
  }
  const checkinByReg = new Map<string, string>();
  for (const c of checkinsRes.data || [])
    checkinByReg.set(c.registration_id, c.checked_in_at);

  const ticketCodeByReg = new Map<string, string>();
  const memberStatusByReg = new Map<string, string>();
  for (const ent of entitlementsRes.data || []) {
    if (ent.entitlement_type === "ticket" && ent.ticket_code) {
      ticketCodeByReg.set(ent.registration_id, ent.ticket_code);
    }
    if (ent.entitlement_type === "membership") {
      memberStatusByReg.set(ent.registration_id, ent.status);
    }
  }

  const participants: EventParticipantRow[] = ((regsRes.data || []) as RegRow[]).map(
    (r) => {
      const ord = orderByReg.get(r.id);
      return {
        registrationId: r.id,
        orderId: ord?.id || null,
        orderReference: ord?.order_reference || null,
        fullName: r.full_name,
        email: r.email_normalized,
        whatsapp: r.whatsapp_normalized,
        ticketName: ticketMap.get(r.ticket_type_id) || "Tiket",
        registrationMode: r.registration_mode,
        registrationStatus: r.status,
        orderStatus: ord?.status || null,
        totalAmount: Number(ord?.total_amount) || 0,
        refundAmount: Number(ord?.refund_amount) || 0,
        reviewReason: ord?.review_reason || null,
        ticketCode: ticketCodeByReg.get(r.id) || null,
        membershipStatus: memberStatusByReg.get(r.id) || null,
        checkedInAt: checkinByReg.get(r.id) || null,
      };
    }
  );

  return (
    <div className="space-y-6 pb-16">
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-border-default/60">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/workshop"
            className="p-2 border border-border-default hover:bg-bg-well rounded-full text-text-secondary hover:text-text-primary transition-colors shrink-0"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <span className="text-[9px] uppercase tracking-[0.25em] font-bold text-text-muted block">
              [ DETAIL WORKSHOP & KELAS ]
            </span>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary mt-0.5">
              {ev.title}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary mt-1">
              <span className="inline-flex items-center gap-1">
                <Calendar size={12} /> {ev.event_date} ·{" "}
                {String(ev.start_time || "").slice(0, 5)}
                {ev.end_time ? `–${String(ev.end_time).slice(0, 5)}` : ""} WIB
              </span>
              <span className="inline-flex items-center gap-1">
                {st.delivery_mode === "online" ? (
                  <Globe size={12} />
                ) : (
                  <MapPin size={12} />
                )}
                {ev.location}
              </span>
            </div>
          </div>
        </div>

        {canEdit && (
          <Link
            href={`/admin/workshop/${ev.id}/edit`}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-border-default hover:border-text-primary bg-bg-card hover:bg-bg-well text-xs font-semibold text-text-primary transition-colors shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Edit Kelas</span>
          </Link>
        )}
      </div>

      <TicketedEventControls
        eventId={ev.id}
        settings={{
          slug: st.slug,
          delivery_mode: st.delivery_mode === "online" ? "online" : "offline",
          status: st.status,
          cancel_reason: st.cancel_reason,
          includes_membership: Boolean(st.includes_membership),
          allow_public_checkout: Boolean(st.allow_public_checkout),
          ticket_count: prices.length,
          min_price: prices.length > 0 ? Math.min(...prices) : null,
        }}
        canEdit={canEdit}
      />

      <EventParticipants
        eventId={ev.id}
        capacity={
          (st.options as { workshop?: { unlimitedQuota?: boolean } } | null)
            ?.workshop?.unlimitedQuota
            ? 0
            : ev.capacity || 0
        }
        participants={participants}
        canEdit={canEdit}
        allowTicketScan={Boolean(
          (st.options as { qr_checkin?: boolean } | null)?.qr_checkin
        )}
      />
    </div>
  );
}
