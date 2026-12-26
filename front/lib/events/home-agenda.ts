import { createClient } from "@/lib/supabase/server";
import {
  getTodayWibDateString,
  isRoutineCommunityEventType,
  resolveAgendaComposition,
  type AgendaCompositionResult,
} from "./agenda-layout";
import {
  listPublicEventsWithStatus,
  sortPublicEvents,
  type PublicEventCatalogItem,
  type PublicEventsCatalogResult,
} from "./public-catalog";

export interface RoutineEventFallback {
  id: string;
  title: string;
  event_type: string;
  event_date: string;
  start_time: string;
  end_time: string | null;
  location: string;
  is_published?: boolean;
}

export interface HomeGalleryAlbum {
  id: string;
  title: string;
  category: string;
  event_date: string | null;
  hero_image_url: string;
  description: string | null;
}

export interface HomePartnerHighlight {
  id: string;
  name: string;
  type: string;
  logo_url: string | null;
  description: string;
  website_url?: string | null;
  instagram_url?: string | null;
  is_featured?: boolean;
}

export type HomeAgendaState =
  | { status: "error" }
  | {
      status: "events";
      composition: AgendaCompositionResult<PublicEventCatalogItem>;
    }
  | { status: "routine"; routineEvent: RoutineEventFallback }
  | { status: "empty" };

export interface HomePageData {
  agenda: HomeAgendaState;
  galleryAlbums: HomeGalleryAlbum[];
  partners: HomePartnerHighlight[];
  featuredPartner: HomePartnerHighlight | null;
  membershipRegistrationOpen: boolean | null;
}

export interface BuildHomeAgendaStateInput {
  catalog: PublicEventsCatalogResult;
  routineCandidates: RoutineEventFallback[];
  routineQueryFailed?: boolean;
  todayWib: string;
}

/**
 * Menentukan status agenda beranda secara deterministik:
 * - Error katalog tidak pernah disamarkan sebagai kosong atau fallback rutin.
 * - Acara publik terbit (termasuk status closed yang masih mendatang) tetap
 *   ditampilkan sesuai urutan tanggal dan jam WIB.
 * - Fallback kegiatan rutin hanya dipakai saat katalog sukses dan kosong,
 *   serta acara rutin terbukti publik, mendatang, bertipe rutin, dan bukan
 *   acara yang dibatalkan/selesai di katalog.
 */
export function buildHomeAgendaState({
  catalog,
  routineCandidates,
  routineQueryFailed = false,
  todayWib,
}: BuildHomeAgendaStateInput): HomeAgendaState {
  if (catalog.status === "error") {
    return { status: "error" };
  }

  const upcomingPublicEvents = sortPublicEvents(
    catalog.events.filter(
      (ev) =>
        (ev.status === "published" || ev.status === "closed") &&
        ev.eventDate >= todayWib
    )
  );

  if (upcomingPublicEvents.length > 0) {
    return {
      status: "events",
      composition: resolveAgendaComposition(upcomingPublicEvents),
    };
  }

  if (routineQueryFailed || routineCandidates.length === 0) {
    return { status: "empty" };
  }

  const inactiveCatalogIds = new Set(
    catalog.events
      .filter((ev) => ev.status === "cancelled" || ev.status === "completed")
      .map((ev) => ev.eventId)
  );

  const validRoutine = routineCandidates
    .filter(
      (ev) =>
        ev.is_published === true &&
        Boolean(ev.event_date) &&
        ev.event_date >= todayWib &&
        isRoutineCommunityEventType(ev.event_type) &&
        !inactiveCatalogIds.has(ev.id)
    )
    .sort((a, b) => {
      const dateDiff = a.event_date.localeCompare(b.event_date);
      if (dateDiff !== 0) return dateDiff;
      const aTime = (a.start_time || "").slice(0, 5) || "99:99";
      const bTime = (b.start_time || "").slice(0, 5) || "99:99";
      return aTime.localeCompare(bTime);
    })[0];

  if (validRoutine) {
    return {
      status: "routine",
      routineEvent: validRoutine,
    };
  }

  return { status: "empty" };
}

type HomeSupabaseClient = Awaited<ReturnType<typeof createClient>>;

export async function loadHomePageData(options?: {
  supabase?: HomeSupabaseClient;
  now?: Date;
}): Promise<HomePageData> {
  const todayWib = getTodayWibDateString(options?.now);

  let supabase: HomeSupabaseClient;
  try {
    supabase = options?.supabase ?? (await createClient());
  } catch (err) {
    if (
      err &&
      typeof err === "object" &&
      "digest" in err &&
      (err as { digest?: string }).digest === "DYNAMIC_SERVER_USAGE"
    ) {
      throw err;
    }
    console.error("[loadHomePageData] Gagal membuat klien Supabase:", err);
    return {
      agenda: { status: "error" },
      galleryAlbums: [],
      partners: [],
      featuredPartner: null,
      membershipRegistrationOpen: null,
    };
  }

  const [catalogSettled, routineSettled, gallerySettled, partnerSettled, checkoutSettled] =
    await Promise.allSettled([
      listPublicEventsWithStatus(supabase),
      supabase
        .from("events")
        .select(
          "id, title, event_type, event_date, start_time, end_time, location, is_published"
        )
        .eq("is_published", true)
        .gte("event_date", todayWib)
        .order("event_date", { ascending: true })
        .order("start_time", { ascending: true })
        .limit(8),
      supabase
        .from("gallery_albums")
        .select("id, title, category, event_date, hero_image_url, description")
        .eq("is_published", true)
        .not("hero_image_url", "is", null)
        .order("event_date", { ascending: false })
        .limit(4),
      supabase
        .from("partners")
        .select(
          "id, name, type, logo_url, description, website_url, instagram_url, is_featured"
        )
        .eq("is_active", true)
        .order("is_featured", { ascending: false })
        .order("order_index", { ascending: true })
        .limit(24),
      supabase
        .from("system_settings")
        .select("value")
        .eq("key", "checkout_enabled")
        .maybeSingle(),
    ]);

  const catalogResult: PublicEventsCatalogResult =
    catalogSettled.status === "fulfilled"
      ? catalogSettled.value
      : {
          status: "error",
          events: [],
          errorCode: "connection_failed",
        };

  let routineCandidates: RoutineEventFallback[] = [];
  let routineQueryFailed = false;
  if (routineSettled.status === "rejected") {
    routineQueryFailed = true;
    console.error("[loadHomePageData] routine rejected:", routineSettled.reason);
  } else if (routineSettled.value.error) {
    routineQueryFailed = true;
    console.error(
      "[loadHomePageData] routine error:",
      routineSettled.value.error.message
    );
  } else {
    routineCandidates = (routineSettled.value.data || []).map((row) => ({
      id: String(row.id),
      title: String(row.title || ""),
      event_type: String(row.event_type || ""),
      event_date: String(row.event_date || ""),
      start_time: String(row.start_time || ""),
      end_time: row.end_time ? String(row.end_time) : null,
      location: String(row.location || ""),
      is_published: Boolean(row.is_published),
    }));
  }

  let galleryAlbums: HomeGalleryAlbum[] = [];
  if (gallerySettled.status === "rejected") {
    console.error("[loadHomePageData] gallery rejected:", gallerySettled.reason);
  } else if (gallerySettled.value.error) {
    console.error(
      "[loadHomePageData] gallery error:",
      gallerySettled.value.error.message
    );
  } else {
    galleryAlbums = (gallerySettled.value.data || [])
      .filter((g) => Boolean(g.hero_image_url))
      .map((g) => ({
        id: String(g.id),
        title: String(g.title || "Dokumentasi Kegiatan"),
        category: String(g.category || "komunitas"),
        event_date: g.event_date ? String(g.event_date) : null,
        hero_image_url: String(g.hero_image_url),
        description: g.description ? String(g.description) : null,
      }));
  }

  let partners: HomePartnerHighlight[] = [];
  let featuredPartner: HomePartnerHighlight | null = null;
  if (partnerSettled.status === "rejected") {
    console.error("[loadHomePageData] partners rejected:", partnerSettled.reason);
  } else if (partnerSettled.value.error) {
    console.error(
      "[loadHomePageData] partners error:",
      partnerSettled.value.error.message
    );
  } else {
    partners = (partnerSettled.value.data || [])
      .filter(
        (p) =>
          Boolean(p.name && String(p.name).trim()) &&
          !/lorem ipsum|dummy text/i.test(String(p.description || ""))
      )
      .map((p) => ({
        id: String(p.id),
        name: String(p.name).trim(),
        type: String(p.type || "lainnya").toLowerCase(),
        logo_url: p.logo_url ? String(p.logo_url) : null,
        description: String(p.description || "").trim(),
        website_url: p.website_url ? String(p.website_url).trim() : null,
        instagram_url: p.instagram_url ? String(p.instagram_url).trim() : null,
        is_featured: Boolean(p.is_featured),
      }));

    const candidate = partners.find((p) => p.description.length >= 20);
    if (candidate) {
      featuredPartner = candidate;
    }
  }

  let membershipRegistrationOpen: boolean | null = null;
  if (checkoutSettled.status === "fulfilled" && !checkoutSettled.value.error) {
    const rawVal = checkoutSettled.value.data?.value;
    if (rawVal === "true" || rawVal === true) {
      membershipRegistrationOpen = true;
    } else if (rawVal === "false" || rawVal === false) {
      membershipRegistrationOpen = false;
    }
  }

  const agenda = buildHomeAgendaState({
    catalog: catalogResult,
    routineCandidates,
    routineQueryFailed,
    todayWib,
  });

  return {
    agenda,
    galleryAlbums,
    partners,
    featuredPartner,
    membershipRegistrationOpen,
  };
}
