import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  writeEventCreate,
  writeEventDelete,
  writeEventUpdate,
  type EventWriteClients,
} from "../event-write";

interface TableCall {
  table: string;
  op: string;
  payload?: unknown;
}

function createMockSupabaseClient(options?: {
  hasRegistrationSettings?: boolean;
  insertedEventId?: string;
}) {
  const calls: TableCall[] = [];
  const hasSettings = options?.hasRegistrationSettings ?? false;
  const insertedEventId = options?.insertedEventId ?? "evt-local-123456";

  const from = vi.fn((table: string) => {
    const chain: Record<string, unknown> = {};

    const terminalSelect = () => ({
      or: () => ({
        limit: () => ({
          maybeSingle: async () => {
            calls.push({ table, op: "select" });
            return { data: null, error: null };
          },
        }),
      }),
      ilike: () => ({
        limit: () => ({
          maybeSingle: async () => {
            calls.push({ table, op: "select" });
            return { data: null, error: null };
          },
        }),
      }),
      eq: () => ({
        maybeSingle: async () => {
          calls.push({ table, op: "select" });
          if (table === "event_registration_settings") {
            return {
              data: hasSettings ? { event_id: insertedEventId } : null,
              error: null,
            };
          }
          return { data: null, error: null };
        },
      }),
    });

    chain.select = vi.fn(() => terminalSelect());
    chain.insert = vi.fn((payload: unknown) => {
      calls.push({ table, op: "insert", payload });
      return {
        select: () => ({
          single: async () => ({
            data: { id: insertedEventId },
            error: null,
          }),
        }),
        then: (resolve: (val: { data: null; error: null }) => void) =>
          resolve({ data: null, error: null }),
      };
    });
    chain.update = vi.fn((payload: unknown) => {
      calls.push({ table, op: "update", payload });
      return {
        eq: async () => ({ data: null, error: null }),
      };
    });
    chain.delete = vi.fn(() => {
      calls.push({ table, op: "delete" });
      return {
        eq: async () => ({ data: null, error: null }),
      };
    });

    return chain;
  });

  return {
    client: { from } as unknown as SupabaseClient,
    from,
    calls,
  };
}

describe("AC-01.1 event write isolation", () => {
  const baseInput = {
    title: "Workshop Public Speaking",
    description: "Belajar bicara di depan umum",
    event_type: "Workshop",
    event_date: "2027-01-15",
    start_time: "09:00",
    end_time: "12:00",
    location: "Co-Working Bandung - Jl. Braga 10",
    capacity: 30,
    created_by: "admin-uuid-1",
  };

  it("does NOT call secondary client for ticketed create (event, type, venue, gallery)", async () => {
    const primary = createMockSupabaseClient({ insertedEventId: "evt-ticket-1" });
    const secondary = createMockSupabaseClient({ insertedEventId: "evt-prod-999" });
    const clients: EventWriteClients = {
      primary: primary.client,
      secondary: secondary.client,
    };

    const result = await writeEventCreate(
      { ...baseInput, registration_enabled: true },
      clients
    );

    expect(result.eventId).toBe("evt-ticket-1");
    expect(result.mode).toBe("local");
    expect(secondary.from).not.toHaveBeenCalled();

    const primaryTables = primary.calls.map((c) => `${c.table}:${c.op}`);
    expect(primaryTables).toContain("event_types:insert");
    expect(primaryTables).toContain("venues:insert");
    expect(primaryTables).toContain("events:insert");
    expect(primaryTables).toContain("gallery_albums:insert");

    // Draft default for ticketed event must be false when is_published is omitted
    const eventInsert = primary.calls.find(
      (c) => c.table === "events" && c.op === "insert"
    );
    const insertedRow = (eventInsert?.payload as Array<Record<string, unknown>>)[0];
    expect(insertedRow.is_published).toBe(false);
  });

  it("keeps dual-sync for legacy non-ticketed create and defaults is_published to true", async () => {
    const primary = createMockSupabaseClient({ insertedEventId: "evt-legacy-1" });
    const secondary = createMockSupabaseClient({ insertedEventId: "evt-legacy-prod" });
    const clients: EventWriteClients = {
      primary: primary.client,
      secondary: secondary.client,
    };

    const result = await writeEventCreate(
      { ...baseInput, registration_enabled: false },
      clients
    );

    expect(result.eventId).toBe("evt-legacy-1");
    expect(result.mode).toBe("dual");
    expect(secondary.from).toHaveBeenCalled();

    const secondaryTables = secondary.calls.map((c) => `${c.table}:${c.op}`);
    expect(secondaryTables).toContain("event_types:insert");
    expect(secondaryTables).toContain("venues:insert");
    expect(secondaryTables).toContain("events:insert");
    expect(secondaryTables).toContain("gallery_albums:insert");

    const eventInsert = primary.calls.find(
      (c) => c.table === "events" && c.op === "insert"
    );
    const insertedRow = (eventInsert?.payload as Array<Record<string, unknown>>)[0];
    expect(insertedRow.is_published).toBe(true);
  });

  it("does NOT call secondary client when updating an existing ticketed event", async () => {
    const primary = createMockSupabaseClient({ hasRegistrationSettings: true });
    const secondary = createMockSupabaseClient();
    const clients: EventWriteClients = {
      primary: primary.client,
      secondary: secondary.client,
    };

    const result = await writeEventUpdate(
      "evt-ticket-1",
      { ...baseInput, is_published: false },
      clients
    );

    expect(result.mode).toBe("local");
    expect(secondary.from).not.toHaveBeenCalled();
    expect(primary.calls.some((c) => c.table === "events" && c.op === "update")).toBe(true);
    expect(primary.calls.some((c) => c.table === "gallery_albums" && c.op === "update")).toBe(true);
  });

  it("uses dual-sync when updating a legacy non-ticketed event", async () => {
    const primary = createMockSupabaseClient({ hasRegistrationSettings: false });
    const secondary = createMockSupabaseClient();
    const clients: EventWriteClients = {
      primary: primary.client,
      secondary: secondary.client,
    };

    const result = await writeEventUpdate(
      "evt-legacy-1",
      { ...baseInput, registration_enabled: false, is_published: true },
      clients
    );

    expect(result.mode).toBe("dual");
    expect(secondary.from).toHaveBeenCalled();
    expect(secondary.calls.some((c) => c.table === "events" && c.op === "update")).toBe(true);
  });

  it("does NOT call secondary client when deleting a ticketed event", async () => {
    const primary = createMockSupabaseClient({ hasRegistrationSettings: true });
    const secondary = createMockSupabaseClient();
    const clients: EventWriteClients = {
      primary: primary.client,
      secondary: secondary.client,
    };

    const result = await writeEventDelete("evt-ticket-1", clients);

    expect(result.mode).toBe("local");
    expect(secondary.from).not.toHaveBeenCalled();
    expect(primary.calls.some((c) => c.table === "events" && c.op === "delete")).toBe(true);
  });

  it("uses dual-sync when deleting a legacy non-ticketed event", async () => {
    const primary = createMockSupabaseClient({ hasRegistrationSettings: false });
    const secondary = createMockSupabaseClient();
    const clients: EventWriteClients = {
      primary: primary.client,
      secondary: secondary.client,
    };

    const result = await writeEventDelete("evt-legacy-1", clients);

    expect(result.mode).toBe("dual");
    expect(secondary.from).toHaveBeenCalled();
    expect(secondary.calls.some((c) => c.table === "events" && c.op === "delete")).toBe(true);
  });

  it("skips auto-saving venue when skipVenueAutoSave is true (e.g. TBA location)", async () => {
    const primary = createMockSupabaseClient({ insertedEventId: "evt-tba-1" });
    const clients: EventWriteClients = { primary: primary.client };

    await writeEventCreate(
      {
        ...baseInput,
        location: "Akan diinfokan kepada peserta yang sudah mendaftar",
        registration_enabled: true,
        skipVenueAutoSave: true,
      },
      clients
    );

    expect(primary.calls.some((c) => c.table === "venues")).toBe(false);
    expect(primary.calls.some((c) => c.table === "events" && c.op === "insert")).toBe(true);
  });
});
