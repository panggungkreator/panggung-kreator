import { describe, expect, it } from "vitest";
import {
  PUBLIC_EVENT_SETTINGS_COLUMNS,
  PUBLIC_EVENT_TICKET_COLUMNS,
  mapPublicEventRow,
  resolvePublicRegistrationState,
  resolveEventPricingSummary,
  isEventQuotaFull,
  sortPublicEvents,
  listPublicEventsWithStatus,
  formatWibSchedule,
  type PublicEventCatalogItem,
} from "../public-catalog";

function createMockSupabase(handlers: {
  settings: () => Promise<{ data: unknown; error: { message: string } | null }>;
  tickets?: () => Promise<{ data: unknown; error: { message: string } | null }>;
}) {
  return {
    from(table: string) {
      if (table === "event_registration_settings") {
        return {
          select: () => ({
            in: () => ({
              eq: () => handlers.settings(),
            }),
          }),
        };
      }
      if (table === "event_ticket_types") {
        return {
          select: () => ({
            in: () => ({
              is: () => ({
                order: () =>
                  handlers.tickets
                    ? handlers.tickets()
                    : Promise.resolve({ data: [], error: null }),
              }),
            }),
          }),
        };
      }
      throw new Error(`Unexpected table ${table}`);
    },
  } as unknown as Parameters<typeof listPublicEventsWithStatus>[0];
}

describe("AC-01.4 public catalog safe projection & state", () => {
  it("never selects private access columns in public projection", () => {
    expect(PUBLIC_EVENT_SETTINGS_COLUMNS).not.toContain("meeting_url");
    expect(PUBLIC_EVENT_SETTINGS_COLUMNS).not.toContain("access_instructions");
    expect(PUBLIC_EVENT_SETTINGS_COLUMNS).not.toContain("event_private_access");
    expect(PUBLIC_EVENT_TICKET_COLUMNS).not.toContain("meeting_url");
  });

  it("returns null for draft or unpublished events so anon receives 404", () => {
    const draftRow = {
      event_id: "evt-1",
      slug: "kelas-draf",
      delivery_mode: "online",
      status: "draft",
      poster_url: null,
      poster_alt: null,
      summary: "Ringkasan",
      benefits: [],
      full_description: "Uraian",
      speakers: [],
      location_instructions: null,
      support_contact: "WA",
      refund_policy: "Kebijakan",
      registration_opens_at: null,
      registration_closes_at: null,
      includes_membership: false,
      allow_public_checkout: false,
      events: {
        id: "evt-1",
        title: "Kelas Draf",
        event_type: "workshop",
        event_date: "2027-01-15",
        start_time: "09:00",
        end_time: "12:00",
        location: "Zoom",
        capacity: 30,
        is_published: false,
      },
    };

    expect(mapPublicEventRow(draftRow, [])).toBeNull();
    expect(
      mapPublicEventRow(
        {
          ...draftRow,
          status: "published",
          events: { ...draftRow.events, is_published: false },
        },
        []
      )
    ).toBeNull();
  });

  it("locks public checkout CTA while allow_public_checkout is false (AC-01)", () => {
    const now = new Date("2027-01-01T02:00:00.000Z");
    const state = resolvePublicRegistrationState(
      {
        status: "published",
        allow_public_checkout: false,
        registration_opens_at: "2026-12-25T02:00:00.000Z",
        registration_closes_at: "2027-01-14T16:59:00.000Z",
      },
      now
    );

    expect(state.canRegister).toBe(false);
    expect(state.badgeLabel).toBe("Segera Dibuka");
  });

  it("disables registration when closed, cancelled, completed, or outside window", () => {
    const now = new Date("2027-01-01T02:00:00.000Z");

    expect(
      resolvePublicRegistrationState(
        {
          status: "closed",
          allow_public_checkout: true,
          registration_opens_at: null,
          registration_closes_at: null,
        },
        now
      ).canRegister
    ).toBe(false);

    expect(
      resolvePublicRegistrationState(
        {
          status: "cancelled",
          allow_public_checkout: true,
          registration_opens_at: null,
          registration_closes_at: null,
        },
        now
      ).badgeLabel
    ).toBe("Dibatalkan");

    expect(
      resolvePublicRegistrationState(
        {
          status: "published",
          allow_public_checkout: true,
          registration_opens_at: "2027-01-10T02:00:00.000Z",
          registration_closes_at: "2027-01-14T02:00:00.000Z",
        },
        now
      ).badgeLabel
    ).toBe("Belum Dibuka");
  });

  it("formats WIB schedule clearly", () => {
    const formatted = formatWibSchedule("2027-01-15", "09:00:00", "12:00:00");
    expect(formatted).toContain("09:00");
    expect(formatted).toContain("12:00");
    expect(formatted).toContain("WIB");
  });

  it("distinguishes valid empty catalog from settings error, ticket error, and connection failure", async () => {
    const validEmpty = await listPublicEventsWithStatus(
      createMockSupabase({
        settings: async () => ({ data: [], error: null }),
      })
    );
    expect(validEmpty).toEqual({ status: "ok", events: [] });

    const settingsError = await listPublicEventsWithStatus(
      createMockSupabase({
        settings: async () => ({
          data: null,
          error: { message: "relation error" },
        }),
      })
    );
    expect(settingsError).toEqual({
      status: "error",
      events: [],
      errorCode: "settings_query_failed",
    });

    const sampleRow = {
      event_id: "evt-1",
      slug: "kelas-berbayar",
      delivery_mode: "offline",
      status: "published",
      poster_url: null,
      poster_alt: null,
      summary: "Ringkasan",
      benefits: [],
      full_description: "Detail",
      speakers: [],
      location_instructions: null,
      support_contact: null,
      refund_policy: null,
      registration_opens_at: null,
      registration_closes_at: null,
      includes_membership: false,
      allow_public_checkout: true,
      events: {
        id: "evt-1",
        title: "Kelas Berbayar",
        event_type: "workshop",
        event_date: "2027-02-10",
        start_time: "14:00:00",
        end_time: "16:00:00",
        location: "Bandung",
        capacity: 30,
        is_published: true,
      },
    };

    const ticketsError = await listPublicEventsWithStatus(
      createMockSupabase({
        settings: async () => ({ data: [sampleRow], error: null }),
        tickets: async () => ({
          data: null,
          error: { message: "ticket read failed" },
        }),
      })
    );
    expect(ticketsError).toEqual({
      status: "error",
      events: [],
      errorCode: "tickets_query_failed",
    });

    const connectionFailed = await listPublicEventsWithStatus(
      createMockSupabase({
        settings: async () => {
          throw new Error("ECONNREFUSED");
        },
      })
    );
    expect(connectionFailed).toEqual({
      status: "error",
      events: [],
      errorCode: "connection_failed",
    });
  });

  it("never infers Gratis or full quota when ticket data is missing or failed", () => {
    expect(resolveEventPricingSummary([])).toEqual({
      kind: "unknown",
      label: "Biaya belum diketahui",
      minPrice: null,
    });

    expect(
      resolveEventPricingSummary(
        [
          {
            id: "t1",
            name: "Umum",
            price: 0,
            quota: 20,
            sales_start_at: null,
            sales_end_at: null,
            audience: "public",
            sort_order: 0,
          },
        ],
        { ticketLoadFailed: true }
      )
    ).toEqual({
      kind: "unknown",
      label: "Biaya belum diketahui",
      minPrice: null,
    });

    expect(
      resolveEventPricingSummary([
        {
          id: "t1",
          name: "Gratis",
          price: 0,
          quota: 20,
          sales_start_at: null,
          sales_end_at: null,
          audience: "public",
          sort_order: 0,
        },
      ])
    ).toEqual({ kind: "free", label: "Gratis", minPrice: 0 });

    expect(
      resolveEventPricingSummary([
        {
          id: "t1",
          name: "Early Bird",
          price: 50000,
          quota: 10,
          sales_start_at: null,
          sales_end_at: null,
          audience: "public",
          sort_order: 0,
        },
        {
          id: "t2",
          name: "Reguler",
          price: 75000,
          quota: 20,
          sales_start_at: null,
          sales_end_at: null,
          audience: "public",
          sort_order: 1,
        },
      ])
    ).toEqual({ kind: "varied", label: "Mulai Rp50.000", minPrice: 50000 });

    expect(isEventQuotaFull({ tickets: [] })).toBe(false);
    expect(
      isEventQuotaFull({ tickets: [], ticketLoadFailed: true, remainingSeats: 0 })
    ).toBe(false);
    expect(
      isEventQuotaFull({
        tickets: [
          {
            id: "t1",
            name: "Umum",
            price: 50000,
            quota: 10,
            sales_start_at: null,
            sales_end_at: null,
            audience: "public",
            sort_order: 0,
          },
        ],
        remainingSeats: 0,
      })
    ).toBe(true);
  });

  it("sorts same-day events stably by startTime then title", () => {
    const base: Omit<PublicEventCatalogItem, "eventId" | "slug" | "title" | "eventDate" | "startTime"> = {
      eventType: "workshop",
      deliveryMode: "offline",
      status: "published",
      endTime: null,
      location: "Bandung",
      locationInstructions: null,
      capacity: 20,
      posterUrl: null,
      posterAlt: null,
      summary: null,
      benefits: [],
      fullDescription: null,
      speakers: [],
      supportContact: null,
      refundPolicy: null,
      registrationOpensAt: null,
      registrationClosesAt: null,
      includesMembership: false,
      allowPublicCheckout: true,
      tickets: [],
    };

    const sorted = sortPublicEvents([
      { ...base, eventId: "3", slug: "sore", title: "Sesi Sore", eventDate: "2027-01-15", startTime: "16:00:00" },
      { ...base, eventId: "2", slug: "pagi-b", title: "Kelas B", eventDate: "2027-01-15", startTime: "09:00:00" },
      { ...base, eventId: "1", slug: "pagi-a", title: "Kelas A", eventDate: "2027-01-15", startTime: "09:00:00" },
      { ...base, eventId: "4", slug: "tanpa-jam", title: "Belum Ada Jam", eventDate: "2027-01-15", startTime: "" },
    ]);

    expect(sorted.map((item) => item.eventId)).toEqual(["1", "2", "3", "4"]);
  });
});
