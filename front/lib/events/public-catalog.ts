import { createClient } from "@/lib/supabase/server";
import {
  googleMapsUrl,
  type WorkshopDetails,
  type WorkshopPaymentMode,
} from "./workshop-details";
import type {
  DeliveryMode,
  EventRegistrationStatus,
  EventSpeaker,
  TicketAudience,
} from "./catalog";

/**
 * Proyeksi kolom publik yang aman untuk halaman /acara dan /acara/[slug].
 * Tidak pernah menyertakan event_private_access (meeting_url / access_instructions)
 * ataupun data pribadi peserta.
 */
export const PUBLIC_EVENT_SETTINGS_COLUMNS = [
  "event_id",
  "slug",
  "delivery_mode",
  "status",
  "poster_url",
  "poster_alt",
  "summary",
  "benefits",
  "full_description",
  "speakers",
  "location_instructions",
  "support_contact",
  "refund_policy",
  "registration_opens_at",
  "registration_closes_at",
  "includes_membership",
  "allow_public_checkout",
  "options",
].join(", ");

export const PUBLIC_EVENT_PARENT_COLUMNS = [
  "id",
  "title",
  "description",
  "event_type",
  "event_date",
  "start_time",
  "end_time",
  "location",
  "capacity",
  "is_published",
].join(", ");

export const PUBLIC_EVENT_TICKET_COLUMNS = [
  "id",
  "event_id",
  "name",
  "price",
  "quota",
  "sales_start_at",
  "sales_end_at",
  "audience",
  "sort_order",
  "fee_mode",
  "fee_type",
  "fee_value",
].join(", ");

export interface PublicTicketType {
  id: string;
  name: string;
  price: number;
  quota: number;
  sales_start_at: string | null;
  sales_end_at: string | null;
  audience: TicketAudience;
  sort_order: number;
  fee_mode?: "global" | "custom";
  fee_type?: "flat" | "percentage" | null;
  fee_value?: number | null;
}

export interface PublicEventCatalogItem {
  eventId: string;
  slug: string;
  title: string;
  eventType: string;
  deliveryMode: DeliveryMode;
  status: Exclude<EventRegistrationStatus, "draft">;
  eventDate: string;
  startTime: string;
  endTime: string | null;
  location: string;
  locationInstructions: string | null;
  googleMapsUrl?: string | null;
  workshopText?: Pick<WorkshopDetails, "summaryHtml" | "descriptionHtml" | "locationHtml" | "singleDescription">;
  capacity: number;
  posterUrl: string | null;
  posterAlt: string | null;
  summary: string | null;
  benefits: string[];
  fullDescription: string | null;
  speakers: EventSpeaker[];
  supportContact: string | null;
  refundPolicy: string | null;
  registrationOpensAt: string | null;
  registrationClosesAt: string | null;
  includesMembership: boolean;
  allowPublicCheckout: boolean;
  unlimitedQuota?: boolean;
  paymentMode?: WorkshopPaymentMode;
  priceTbd?: boolean;
  manualContactName?: string | null;
  manualContactWhatsapp?: string | null;
  tickets: PublicTicketType[];
}

export interface PublicRegistrationState {
  canRegister: boolean;
  badgeLabel: string;
  ctaLabel: string;
  reason?: string;
}

export type PublicCatalogErrorCode =
  | "settings_query_failed"
  | "tickets_query_failed"
  | "connection_failed";

export interface PublicEventsCatalogResult {
  status: "ok" | "error";
  events: PublicEventCatalogItem[];
  errorCode?: PublicCatalogErrorCode;
}

export interface EventPricingSummary {
  kind: "unknown" | "free" | "fixed" | "varied";
  label: string;
  minPrice: number | null;
}

const PUBLIC_VISIBLE_STATUSES = new Set([
  "published",
  "closed",
  "completed",
  "cancelled",
]);

export function mapPublicEventRow(
  row: Record<string, unknown> | null,
  tickets: PublicTicketType[]
): PublicEventCatalogItem | null {
  if (!row) return null;
  const status = String(row.status || "");
  if (!PUBLIC_VISIBLE_STATUSES.has(status)) return null;

  const rawEvent = Array.isArray(row.events) ? row.events[0] : row.events;
  const ev = rawEvent as Record<string, unknown> | null | undefined;
  if (!ev || ev.is_published !== true) return null;

  const details = (row.options as { workshop?: WorkshopDetails } | null)?.workshop;
  return {
    eventId: String(ev.id),
    slug: String(row.slug),
    title: String(ev.title || ""),
    eventType: String(ev.event_type || "lainnya"),
    deliveryMode: row.delivery_mode === "online" ? "online" : "offline",
    status: status as Exclude<EventRegistrationStatus, "draft">,
    eventDate: String(ev.event_date || ""),
    startTime: String(ev.start_time || ""),
    endTime: ev.end_time ? String(ev.end_time) : null,
    location: String(ev.location || ""),
    locationInstructions: row.location_instructions
      ? String(row.location_instructions)
      : null,
    googleMapsUrl: row.delivery_mode === "offline" ? googleMapsUrl(details?.coordinates) : null,
    workshopText: details && {
      summaryHtml: details.summaryHtml,
      descriptionHtml: details.descriptionHtml,
      locationHtml: details.locationHtml,
      singleDescription: details.singleDescription,
    },
    capacity: Number(ev.capacity) || 0,
    posterUrl: row.poster_url ? String(row.poster_url) : null,
    posterAlt: row.poster_alt ? String(row.poster_alt) : null,
    summary: row.summary ? String(row.summary) : null,
    benefits: Array.isArray(row.benefits)
      ? row.benefits.map((b) => String(b)).filter(Boolean)
      : [],
    fullDescription: row.full_description ? String(row.full_description)
      : !row.summary && ev.description ? String(ev.description) : null,
    speakers: Array.isArray(row.speakers) ? (row.speakers as EventSpeaker[]) : [],
    supportContact: row.support_contact ? String(row.support_contact) : null,
    refundPolicy: row.refund_policy ? String(row.refund_policy) : null,
    registrationOpensAt: row.registration_opens_at
      ? String(row.registration_opens_at)
      : null,
    registrationClosesAt: row.registration_closes_at
      ? String(row.registration_closes_at)
      : null,
    includesMembership: Boolean(row.includes_membership),
    allowPublicCheckout: Boolean(row.allow_public_checkout),
    unlimitedQuota: Boolean(details?.unlimitedQuota),
    paymentMode: details?.paymentMode === "manual" ? "manual" : "mayar",
    priceTbd: Boolean(details?.priceTbd),
    manualContactName: details?.manualContactName || null,
    manualContactWhatsapp: details?.manualContactWhatsapp || null,
    tickets,
  };
}

export function resolvePublicRegistrationState(
  input: {
    status: EventRegistrationStatus;
    allow_public_checkout: boolean;
    registration_opens_at: string | null;
    registration_closes_at: string | null;
  },
  now: Date = new Date()
): PublicRegistrationState {
  if (input.status === "cancelled") {
    return {
      canRegister: false,
      badgeLabel: "Dibatalkan",
      ctaLabel: "Acara Dibatalkan",
      reason: "Acara ini telah dibatalkan oleh penyelenggara.",
    };
  }
  if (input.status === "completed") {
    return {
      canRegister: false,
      badgeLabel: "Selesai",
      ctaLabel: "Acara Selesai",
      reason: "Acara ini telah selesai dilaksanakan.",
    };
  }
  if (input.status === "closed") {
    return {
      canRegister: false,
      badgeLabel: "Ditutup",
      ctaLabel: "Pendaftaran Ditutup",
      reason: "Pendaftaran untuk acara ini telah ditutup.",
    };
  }
  if (input.status === "draft") {
    return {
      canRegister: false,
      badgeLabel: "Draf",
      ctaLabel: "Belum Tersedia",
    };
  }

  const opensAt = input.registration_opens_at
    ? new Date(input.registration_opens_at)
    : null;
  const closesAt = input.registration_closes_at
    ? new Date(input.registration_closes_at)
    : null;

  if (opensAt && !Number.isNaN(opensAt.getTime()) && now.getTime() < opensAt.getTime()) {
    return {
      canRegister: false,
      badgeLabel: "Belum Dibuka",
      ctaLabel: "Pendaftaran Belum Dibuka",
      reason: "Pendaftaran akan dibuka sesuai jadwal yang tertera.",
    };
  }

  if (closesAt && !Number.isNaN(closesAt.getTime()) && now.getTime() > closesAt.getTime()) {
    return {
      canRegister: false,
      badgeLabel: "Ditutup",
      ctaLabel: "Pendaftaran Ditutup",
      reason: "Masa pendaftaran untuk acara ini telah berakhir.",
    };
  }

  if (!input.allow_public_checkout) {
    return {
      canRegister: false,
      badgeLabel: "Segera Dibuka",
      ctaLabel: "Pendaftaran Segera Dibuka",
      reason: "Pendaftaran sedang dipersiapkan dan akan segera dibuka.",
    };
  }

  return {
    canRegister: true,
    badgeLabel: "Dibuka",
    ctaLabel: "Amankan Kursimu",
  };
}

export { formatWibSchedule } from "./catalog";

export function formatRupiah(amount: number): string {
  if (amount <= 0) return "Gratis";
  return `Rp${amount.toLocaleString("id-ID")}`;
}

export function resolveEventPricingSummary(
  tickets: PublicTicketType[],
  options?: { ticketLoadFailed?: boolean }
): EventPricingSummary {
  if (options?.ticketLoadFailed || !Array.isArray(tickets) || tickets.length === 0) {
    return {
      kind: "unknown",
      label: "Biaya belum diketahui",
      minPrice: null,
    };
  }

  const prices = tickets
    .map((t) => Number(t.price))
    .filter((price) => Number.isFinite(price) && price >= 0);

  if (prices.length === 0) {
    return {
      kind: "unknown",
      label: "Biaya belum diketahui",
      minPrice: null,
    };
  }

  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);

  if (minPrice === maxPrice) {
    if (minPrice === 0) {
      return { kind: "free", label: "Gratis", minPrice: 0 };
    }
    return { kind: "fixed", label: formatRupiah(minPrice), minPrice };
  }

  if (minPrice > 0) {
    return {
      kind: "varied",
      label: `Mulai ${formatRupiah(minPrice)}`,
      minPrice,
    };
  }

  return {
    kind: "varied",
    label: "Lihat pilihan tiket",
    minPrice: 0,
  };
}

export function isEventQuotaFull(event: {
  tickets: PublicTicketType[];
  ticketLoadFailed?: boolean;
  remainingSeats?: number | null;
}): boolean {
  if (event.ticketLoadFailed || !Array.isArray(event.tickets) || event.tickets.length === 0) {
    return false;
  }
  if (typeof event.remainingSeats === "number") {
    return event.remainingSeats <= 0;
  }
  return event.tickets.every((t) => t.quota <= 0);
}

function normalizeSortTime(startTime?: string | null): string {
  const cleaned = (startTime || "").trim();
  if (!cleaned) return "99:99";
  return cleaned.slice(0, 5);
}

export function sortPublicEvents(
  items: PublicEventCatalogItem[]
): PublicEventCatalogItem[] {
  return [...items].sort((a, b) => {
    const dateDiff = a.eventDate.localeCompare(b.eventDate);
    if (dateDiff !== 0) return dateDiff;

    const timeDiff = normalizeSortTime(a.startTime).localeCompare(
      normalizeSortTime(b.startTime)
    );
    if (timeDiff !== 0) return timeDiff;

    const titleDiff = a.title.localeCompare(b.title, "id");
    if (titleDiff !== 0) return titleDiff;

    return a.slug.localeCompare(b.slug);
  });
}

type PublicCatalogSupabaseClient = Awaited<ReturnType<typeof createClient>>;

export async function listPublicEventsWithStatus(
  supabaseOverride?: PublicCatalogSupabaseClient
): Promise<PublicEventsCatalogResult> {
  try {
    const supabase = supabaseOverride ?? (await createClient());
    const { data: settingsRows, error } = await supabase
      .from("event_registration_settings")
      .select(`${PUBLIC_EVENT_SETTINGS_COLUMNS}, events!inner(${PUBLIC_EVENT_PARENT_COLUMNS})`)
      .in("status", ["published", "closed", "completed", "cancelled"])
      .eq("events.is_published", true);

    if (error) {
      console.error("[listPublicEventsWithStatus] settings error:", error.message);
      return {
        status: "error",
        events: [],
        errorCode: "settings_query_failed",
      };
    }

    if (!settingsRows || settingsRows.length === 0) {
      return { status: "ok", events: [] };
    }

    const eventIds = settingsRows.map((r) =>
      String((r as unknown as Record<string, unknown>).event_id)
    );
    const { data: ticketRows, error: ticketError } = await supabase
      .from("event_ticket_types")
      .select(PUBLIC_EVENT_TICKET_COLUMNS)
      .in("event_id", eventIds)
      .is("archived_at", null)
      .order("sort_order", { ascending: true });

    if (ticketError) {
      console.error(
        "[listPublicEventsWithStatus] tickets error:",
        ticketError.message
      );
      return {
        status: "error",
        events: [],
        errorCode: "tickets_query_failed",
      };
    }

    const ticketsByEvent = new Map<string, PublicTicketType[]>();
    for (const raw of (ticketRows || []) as unknown as Array<Record<string, unknown>>) {
      const eid = String(raw.event_id);
      const list = ticketsByEvent.get(eid) || [];
      list.push({
        id: String(raw.id),
        name: String(raw.name),
        price: Number(raw.price) || 0,
        quota: Number(raw.quota) || 0,
        sales_start_at: raw.sales_start_at ? String(raw.sales_start_at) : null,
        sales_end_at: raw.sales_end_at ? String(raw.sales_end_at) : null,
        audience: (raw.audience as TicketAudience) || "public",
        sort_order: Number(raw.sort_order) || 0,
        fee_mode: raw.fee_mode === "custom" ? "custom" : "global",
        fee_type:
          raw.fee_type === "percentage"
            ? "percentage"
            : raw.fee_type === "flat"
              ? "flat"
              : null,
        fee_value:
          raw.fee_value !== null && raw.fee_value !== undefined
            ? Number(raw.fee_value)
            : null,
      });
      ticketsByEvent.set(eid, list);
    }

    const mapped = settingsRows
      .map((row) => {
        const rec = row as unknown as Record<string, unknown>;
        return mapPublicEventRow(
          rec,
          ticketsByEvent.get(String(rec.event_id)) || []
        );
      })
      .filter((item): item is PublicEventCatalogItem => item !== null);

    return {
      status: "ok",
      events: sortPublicEvents(mapped),
    };
  } catch (err) {
    console.error("[listPublicEventsWithStatus]", err);
    return {
      status: "error",
      events: [],
      errorCode: "connection_failed",
    };
  }
}

export async function listPublicEvents(): Promise<PublicEventCatalogItem[]> {
  const result = await listPublicEventsWithStatus();
  return result.events;
}

export async function getPublicEventBySlug(
  slug: string
): Promise<PublicEventCatalogItem | null> {
  if (!slug?.trim()) return null;

  try {
    const supabase = await createClient();
    const { data: row, error } = await supabase
      .from("event_registration_settings")
      .select(`${PUBLIC_EVENT_SETTINGS_COLUMNS}, events!inner(${PUBLIC_EVENT_PARENT_COLUMNS})`)
      .eq("slug", slug.trim().toLowerCase())
      .in("status", ["published", "closed", "completed", "cancelled"])
      .eq("events.is_published", true)
      .maybeSingle();

    if (error || !row) return null;

    const rec = row as unknown as Record<string, unknown>;
    const eventId = String(rec.event_id);

    const { data: ticketRows } = await supabase
      .from("event_ticket_types")
      .select(PUBLIC_EVENT_TICKET_COLUMNS)
      .eq("event_id", eventId)
      .is("archived_at", null)
      .order("sort_order", { ascending: true });

    const tickets: PublicTicketType[] = (
      (ticketRows || []) as unknown as Array<Record<string, unknown>>
    ).map((raw) => ({
      id: String(raw.id),
      name: String(raw.name),
      price: Number(raw.price) || 0,
      quota: Number(raw.quota) || 0,
      sales_start_at: raw.sales_start_at ? String(raw.sales_start_at) : null,
      sales_end_at: raw.sales_end_at ? String(raw.sales_end_at) : null,
      audience: (raw.audience as TicketAudience) || "public",
      sort_order: Number(raw.sort_order) || 0,
      fee_mode: raw.fee_mode === "custom" ? "custom" : "global",
      fee_type:
        raw.fee_type === "percentage"
          ? "percentage"
          : raw.fee_type === "flat"
            ? "flat"
            : null,
      fee_value:
        raw.fee_value !== null && raw.fee_value !== undefined
          ? Number(raw.fee_value)
          : null,
    }));

    return mapPublicEventRow(rec, tickets);
  } catch (err) {
    console.error("[getPublicEventBySlug]", err);
    return null;
  }
}

export async function listPublicEventSlugsForSitemap(): Promise<string[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("event_registration_settings")
      .select("slug, events!inner(is_published)")
      .in("status", ["published", "closed", "completed", "cancelled"])
      .eq("events.is_published", true);

    return (data || [])
      .map((r) => String((r as unknown as Record<string, unknown>).slug || ""))
      .filter(Boolean);
  } catch {
    return [];
  }
}
