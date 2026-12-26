import { describe, expect, it } from "vitest";
import { buildHomeAgendaState, loadHomePageData } from "../home-agenda";
import type { PublicEventCatalogItem } from "../public-catalog";

function makeCatalogEvent(
  overrides: Partial<PublicEventCatalogItem> = {}
): PublicEventCatalogItem {
  return {
    eventId: "evt-1",
    slug: "workshop-public-speaking",
    title: "Workshop Public Speaking",
    eventType: "workshop",
    deliveryMode: "offline",
    status: "published",
    eventDate: "2026-12-28",
    startTime: "10:00:00",
    endTime: "12:00:00",
    location: "Bandung",
    locationInstructions: null,
    capacity: 30,
    posterUrl: null,
    posterAlt: null,
    summary: "Latihan langsung membuka presentasi.",
    benefits: [],
    fullDescription: null,
    speakers: [],
    supportContact: null,
    refundPolicy: null,
    registrationOpensAt: null,
    registrationClosesAt: null,
    includesMembership: false,
    allowPublicCheckout: true,
    tickets: [
      {
        id: "t-1",
        name: "Umum",
        price: 50000,
        quota: 30,
        sales_start_at: null,
        sales_end_at: null,
        audience: "public",
        sort_order: 0,
      },
    ],
    ...overrides,
  };
}

describe("RB-02 home agenda state & source isolation", () => {
  it("never shows routine fallback as success when catalog query fails", () => {
    const state = buildHomeAgendaState({
      catalog: {
        status: "error",
        events: [],
        errorCode: "tickets_query_failed",
      },
      routineCandidates: [
        {
          id: "r1",
          title: "Open Mic Mingguan",
          event_type: "open_mic",
          event_date: "2026-12-27",
          start_time: "19:00:00",
          end_time: "21:00:00",
          location: "Bandung",
          is_published: true,
        },
      ],
      todayWib: "2026-12-25",
    });

    expect(state).toEqual({ status: "error" });
  });

  it("uses routine fallback only when catalog is ok, empty, and routine event is public, upcoming, and routine type", () => {
    const valid = buildHomeAgendaState({
      catalog: { status: "ok", events: [] },
      routineCandidates: [
        {
          id: "r-workshop",
          title: "Workshop Non-Rutin",
          event_type: "workshop",
          event_date: "2026-12-26",
          start_time: "10:00:00",
          end_time: null,
          location: "Bandung",
          is_published: true,
        },
        {
          id: "r-openmic",
          title: "Open Mic Mingguan",
          event_type: "open_mic",
          event_date: "2026-12-27",
          start_time: "19:00:00",
          end_time: "21:00:00",
          location: "Bandung",
          is_published: true,
        },
      ],
      todayWib: "2026-12-25",
    });

    expect(valid.status).toBe("routine");
    if (valid.status === "routine") {
      expect(valid.routineEvent.id).toBe("r-openmic");
    }

    const unpublishedOnly = buildHomeAgendaState({
      catalog: { status: "ok", events: [] },
      routineCandidates: [
        {
          id: "r-draft",
          title: "Open Mic Draft",
          event_type: "open_mic",
          event_date: "2026-12-27",
          start_time: "19:00:00",
          end_time: null,
          location: "Bandung",
          is_published: false,
        },
      ],
      todayWib: "2026-12-25",
    });
    expect(unpublishedOnly).toEqual({ status: "empty" });
  });

  it("keeps upcoming closed events visible while filtering out cancelled, completed, and past events", () => {
    const state = buildHomeAgendaState({
      catalog: {
        status: "ok",
        events: [
          makeCatalogEvent({
            eventId: "past",
            slug: "past",
            eventDate: "2026-12-24",
          }),
          makeCatalogEvent({
            eventId: "cancelled",
            slug: "cancelled",
            status: "cancelled",
            eventDate: "2026-12-29",
          }),
          makeCatalogEvent({
            eventId: "closed-upcoming",
            slug: "closed-upcoming",
            status: "closed",
            eventDate: "2026-12-27",
          }),
          makeCatalogEvent({
            eventId: "open-upcoming",
            slug: "open-upcoming",
            status: "published",
            eventDate: "2026-12-26",
          }),
        ],
      },
      routineCandidates: [],
      todayWib: "2026-12-25",
    });

    expect(state.status).toBe("events");
    if (state.status === "events") {
      expect(state.composition.mode).toBe("pair");
      expect(state.composition.items.map((e) => e.eventId)).toEqual([
        "open-upcoming",
        "closed-upcoming",
      ]);
    }
  });

  it("isolates gallery and membership data when agenda catalog fails", async () => {
    const mockClient = {
      from(table: string) {
        if (table === "event_registration_settings") {
          return {
            select: () => ({
              in: () => ({
                eq: async () => ({
                  data: null,
                  error: { message: "db timeout" },
                }),
              }),
            }),
          };
        }
        if (table === "events") {
          return {
            select: () => ({
              eq: () => ({
                gte: () => ({
                  order: () => ({
                    order: () => ({
                      limit: async () => ({ data: [], error: null }),
                    }),
                  }),
                }),
              }),
            }),
          };
        }
        if (table === "gallery_albums") {
          return {
            select: () => ({
              eq: () => ({
                not: () => ({
                  order: () => ({
                    limit: async () => ({
                      data: [
                        {
                          id: "alb-1",
                          title: "Sesi Latihan Desember",
                          category: "open_mic",
                          event_date: "2026-12-10",
                          hero_image_url: "/assets/landing-page/sharing-session.jpg",
                          description: "Diskusi bersama anggota.",
                        },
                      ],
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
          };
        }
        if (table === "partners") {
          return {
            select: () => ({
              eq: () => ({
                order: () => ({
                  order: () => ({
                    limit: async () => ({ data: [], error: null }),
                  }),
                }),
              }),
            }),
          };
        }
        if (table === "system_settings") {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { value: "true" },
                  error: null,
                }),
              }),
            }),
          };
        }
        throw new Error(`Unexpected table ${table}`);
      },
    } as unknown as NonNullable<Parameters<typeof loadHomePageData>[0]>["supabase"];

    const res = await loadHomePageData({
      supabase: mockClient,
      now: new Date("2026-12-25T10:00:00.000Z"),
    });

    expect(res.agenda).toEqual({ status: "error" });
    expect(res.galleryAlbums).toHaveLength(1);
    expect(res.galleryAlbums[0].title).toBe("Sesi Latihan Desember");
    expect(res.featuredPartner).toBeNull();
    expect(res.membershipRegistrationOpen).toBe(true);
  });
});
