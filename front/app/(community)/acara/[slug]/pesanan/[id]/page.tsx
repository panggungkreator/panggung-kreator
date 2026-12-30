import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  Sparkles,
  AlertTriangle,
  Globe,
  MapPin,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { verifyOrderAccess } from "@/lib/events/delivery";
import { isActiveTicket } from "@/lib/events/workshop-ticket";
import { WorkshopTicket } from "@/components/WorkshopTicket";
import { formatRupiah, formatWibSchedule } from "@/lib/events/public-catalog";
import { resolveMembershipGroupInvite } from "@/lib/payments/membership-whatsapp";
import { OrderStatusClient } from "./OrderStatusClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tiket & Pesanan Acara | Panggung Kreator",
  robots: { index: false, follow: false },
};

export default async function EventOrderProtectedPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; id: string }> | { slug: string; id: string };
  searchParams: Promise<{ t?: string }> | { t?: string };
}) {
  const { slug, id: orderId } = await params;
  const sp = await searchParams;
  const rawToken = typeof sp?.t === "string" ? sp.t : null;

  const supabaseUser = await createClient();
  const {
    data: { user },
  } = await supabaseUser.auth.getUser();

  const access = await verifyOrderAccess({
    orderId,
    sessionUserId: user?.id || null,
    rawToken,
  });

  if (!access.authorized) {
    return (
      <div className="min-h-[70vh] bg-white dark:bg-[#2c2c2c] text-[#2c2c2c] dark:text-white px-6 py-16">
        <div className="max-w-lg mx-auto border border-current/25 p-8 space-y-5">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest font-bold">
            <Lock size={15} />
            <span>Akses Terbatas</span>
          </div>
          <h1 className="text-2xl font-black">Verifikasi Kepemilikan Diperlukan</h1>
          <p className="text-sm opacity-80 leading-relaxed">
            Halaman tiket ini dilindungi. Silakan buka tautan tiket yang dikirimkan ke email Anda atau masuk menggunakan akun member yang terdaftar pada pesanan ini.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={`/login?next=${encodeURIComponent(`/acara/${slug}/pesanan/${orderId}`)}`}
              className="px-5 py-3 bg-[#2c2c2c] text-white dark:bg-white dark:text-[#2c2c2c] text-xs font-bold uppercase tracking-[0.18em]"
            >
              Masuk sebagai Member
            </Link>
            <Link
              href={`/acara/${slug}`}
              className="px-5 py-3 border border-current/30 text-xs font-bold uppercase tracking-[0.18em]"
            >
              Kembali ke Detail Acara
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const supabaseAdmin = createServiceRoleClient();
  const { data: order } = await supabaseAdmin
    .from("event_orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (!order) {
    return (
      <div className="min-h-[60vh] px-6 py-16 text-center">
        <p className="text-sm">Pesanan tidak ditemukan.</p>
      </div>
    );
  }

  const [
    { data: reg },
    { data: ev },
    { data: settings },
    { data: ticket },
    { data: entitlements },
    { data: latestAttempt },
    { data: privateAccess },
  ] = await Promise.all([
    supabaseAdmin
      .from("event_registrations")
      .select("full_name, email_normalized, whatsapp_normalized, status, includes_membership_snapshot")
      .eq("id", order.registration_id)
      .maybeSingle(),
    supabaseAdmin
      .from("events")
      .select("title, event_date, start_time, end_time, location")
      .eq("id", order.event_id)
      .maybeSingle(),
    supabaseAdmin
      .from("event_registration_settings")
      .select("slug, delivery_mode, status, location_instructions, support_contact, poster_url, poster_alt")
      .eq("event_id", order.event_id)
      .maybeSingle(),
    supabaseAdmin
      .from("event_ticket_types")
      .select("name")
      .eq("id", order.ticket_type_id)
      .maybeSingle(),
    supabaseAdmin
      .from("event_entitlements")
      .select("entitlement_type, status, ticket_code, reason")
      .eq("order_id", order.id),
    supabaseAdmin
      .from("event_payment_attempts")
      .select("payment_url, status")
      .eq("order_id", order.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabaseAdmin
      .from("event_private_access")
      .select("meeting_url, access_instructions")
      .eq("event_id", order.event_id)
      .maybeSingle(),
  ]);

  const ticketEnt = (entitlements || []).find((e) => e.entitlement_type === "ticket");
  const membershipEnt = (entitlements || []).find(
    (e) => e.entitlement_type === "membership"
  );
  const groupInviteUrl =
    membershipEnt?.status === "granted" ? await resolveMembershipGroupInvite() : null;
  const isConfirmed =
    (order.status === "paid" || order.status === "free") &&
    ticketEnt?.status === "granted";
  const isEventCancelled = settings?.status === "cancelled";
  const ticketCode = ticketEnt?.ticket_code;
  const activeTicket = isActiveTicket(order.status, reg?.status, ticketEnt?.status, settings?.status, ticketCode);

  return (
    <div className="min-h-[75vh] bg-white dark:bg-[#2c2c2c] text-[#2c2c2c] dark:text-white px-6 py-12">
      <div className="max-w-2xl mx-auto space-y-6">
        <Link
          href={`/acara/${settings?.slug || slug}`}
          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] font-bold hover:underline"
        >
          <ArrowLeft size={14} />
          <span>Kembali ke Halaman Acara</span>
        </Link>

        <div className="border border-[#2c2c2c] dark:border-white p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-current/15 pb-4">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-60">
                Referensi Pesanan
              </span>
              <p className="font-mono text-sm font-bold mt-0.5">
                {order.order_reference}
              </p>
            </div>
            <span className="px-3 py-1 bg-[#ffe78a] text-black font-mono text-xs font-bold uppercase">
              {isConfirmed
                ? "Terkonfirmasi"
                : order.status === "pending"
                  ? "Menunggu Pembayaran"
                  : order.status === "review"
                    ? "Dalam Peninjauan"
                    : order.status}
            </span>
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-black">{ev?.title || "Acara"}</h1>
            {ev && (
              <p className="font-mono text-xs opacity-80">
                {formatWibSchedule(ev.event_date, ev.start_time, ev.end_time)}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs border-y border-current/15 py-4">
            <div>
              <span className="block font-mono text-[10px] uppercase opacity-60">
                Peserta
              </span>
              <p className="font-bold mt-0.5">{reg?.full_name}</p>
              <p className="opacity-75">{reg?.email_normalized}</p>
            </div>
            <div>
              <span className="block font-mono text-[10px] uppercase opacity-60">
                Tiket & Total
              </span>
              <p className="font-bold mt-0.5">
                {ticket?.name || "Umum"} · {formatRupiah(order.total_amount)}
              </p>
            </div>
          </div>

          {activeTicket && ev && reg && (
            <WorkshopTicket preview={false} data={{
              eventTitle: ev.title,
              posterUrl: settings?.poster_url ?? null,
              posterAlt: settings?.poster_alt || ev.title,
              scheduleWib: formatWibSchedule(ev.event_date, ev.start_time, ev.end_time),
              locationLabel: ev.location,
              participantName: reg.full_name,
              ticketName: ticket?.name || "Umum",
              ticketCode,
            }} />
          )}

          {/* Status Tiket & Akses Online/Offline */}
          {isConfirmed && !isEventCancelled && (
            <div className="p-4 border border-emerald-600/40 bg-emerald-500/10 space-y-3 text-xs">
              <p className="font-bold flex items-center gap-2 text-sm">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                <span>Tiket Anda Aktif</span>
              </p>

              {settings?.delivery_mode === "online" ? (
                <div className="space-y-2 pt-1">
                  <p className="font-bold flex items-center gap-1.5">
                    <Globe size={14} /> Akses Kelas Online ({ev?.location})
                  </p>
                  {privateAccess?.meeting_url && (
                    <a
                      href={privateAccess.meeting_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block px-4 py-2 bg-[#2c2c2c] text-white dark:bg-white dark:text-[#2c2c2c] font-bold uppercase tracking-wider"
                    >
                      Buka Tautan Rapat
                    </a>
                  )}
                  {privateAccess?.access_instructions && (
                    <p className="opacity-85 whitespace-pre-line">
                      {privateAccess.access_instructions}
                    </p>
                  )}
                  <p className="text-[11px] opacity-70 pt-1">
                    Mohon jangan membagikan tautan rapat ini kepada pihak lain. Tautan yang sudah disalin tidak dapat ditarik kembali tanpa kontrol penyedia rapat.
                  </p>
                </div>
              ) : (
                <div className="space-y-1 pt-1">
                  <p className="font-bold flex items-center gap-1.5">
                    <MapPin size={14} /> Lokasi Acara: {ev?.location}
                  </p>
                  {settings?.location_instructions && (
                    <p className="opacity-85">{settings.location_instructions}</p>
                  )}
                  {activeTicket && <p className="opacity-75">Tunjukkan QR atau kode tiket saat check-in di lokasi.</p>}
                </div>
              )}
            </div>
          )}

          {/* Status Aktivasi Membership Bundel (terpisah dari tiket) */}
          {membershipEnt && (
            <div className="p-4 border border-current/20 text-xs space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <Sparkles size={14} /> Hak Membership Panggung Kreator
              </p>
              {membershipEnt.status === "granted" ? (
                <div className="space-y-2.5">
                  <p className="text-emerald-700 dark:text-emerald-300">
                    Aktif! Akun membership Anda telah diaktifkan. Anda dapat masuk di halaman Login / Profil Saya.
                  </p>
                  {groupInviteUrl ? (
                    <a
                      href={groupInviteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold uppercase tracking-wider"
                    >
                      Gabung ke Grup WhatsApp Member
                    </a>
                  ) : (
                    <p className="text-[11px] opacity-75">
                      Tautan grup WhatsApp member juga dapat diakses dari halaman Profil Saya atau dikirimkan oleh tim admin.
                    </p>
                  )}
                </div>
              ) : membershipEnt.status === "retry" || membershipEnt.status === "pending" ? (
                <p className="text-amber-700 dark:text-amber-300">
                  Tiket kelas Anda tetap aktif. Aktivasi akun membership sedang diproses ulang secara otomatis oleh sistem — Anda tidak perlu membayar ulang.
                </p>
              ) : (
                <p className="text-red-600 dark:text-red-400">
                  Status hak membership: {membershipEnt.status}.
                </p>
              )}
            </div>
          )}

          {order.status === "review" && (
            <div className="p-4 border border-amber-600/40 bg-amber-500/10 text-xs flex items-start gap-2">
              <AlertTriangle size={15} className="shrink-0 mt-0.5 text-amber-600" />
              <div>
                <p className="font-bold">Pesanan Sedang Ditinjau Petugas</p>
                <p className="opacity-85 mt-0.5">
                  Tim kami sedang mencocokkan pembayaran Anda. Hubungi bantuan bila diperlukan: {settings?.support_contact || "Admin Panggung Kreator"}.
                </p>
              </div>
            </div>
          )}

          {order.status === "pending" && (
            <div className="space-y-2 text-xs">
              <p className="flex items-center gap-1.5 font-semibold">
                <Clock size={14} /> Selesaikan pembayaran sebelum masa reservasi berakhir.
              </p>
              <OrderStatusClient
                orderId={order.id}
                paymentUrl={latestAttempt?.payment_url}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
