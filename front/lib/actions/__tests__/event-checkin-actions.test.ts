import { beforeEach, expect, it, vi } from "vitest";
import { checkPermission } from "@/lib/check-permission";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { checkinTicketCodeAction, checkinEventParticipantAction } from "../event-checkin-actions";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/check-permission", () => ({ checkPermission: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/service-role", () => ({ createServiceRoleClient: vi.fn() }));

type Row = Record<string, unknown>;
const ticketCode = "TKT-99887766";
let tables: Record<string, Row[]>;
let checkins: Row[];

beforeEach(() => {
  vi.resetAllMocks();
  checkins = [];
  tables = {
    event_checkins: checkins,
    event_registration_settings: [{ event_id: "evt-1", status: "published" }],
    event_registrations: [{ id: "reg-1", event_id: "evt-1", status: "confirmed", full_name: "Rina" }],
    event_orders: [{ id: "ord-1", event_id: "evt-1", registration_id: "reg-1", status: "paid" }],
    event_entitlements: [{ order_id: "ord-1", registration_id: "reg-1", entitlement_type: "ticket", ticket_code: ticketCode, status: "granted" }],
  };
  vi.mocked(checkPermission).mockResolvedValue(true);
  vi.mocked(createClient).mockResolvedValue({
    auth: { getUser: async () => ({ data: { user: { id: "staff-1" } } }) },
  } as unknown as Awaited<ReturnType<typeof createClient>>);
  vi.mocked(createServiceRoleClient).mockReturnValue({
    from(table: string) {
      const filters: [string, unknown][] = [];
      let values: Row[] = [];
      const query = {
        select: () => query,
        eq: (key: string, value: unknown) => { filters.push([key, value]); return query; },
        insert: (rows: Row[]) => { values = rows; return query; },
        maybeSingle: async () => ({
          data: tables[table].find((row) => filters.every(([key, value]) => row[key] === value)) ?? null,
          error: null,
        }),
        single: async () => {
          const entry = values[0];
          if (checkins.some((row) => row.registration_id === entry.registration_id)) {
            return { data: null, error: { code: "23505" } };
          }
          const row = { ...entry, checked_in_at: "2027-01-15T12:00:00Z" };
          checkins.push(row);
          return { data: row, error: null };
        },
      };
      return query;
    },
  } as unknown as ReturnType<typeof createServiceRoleClient>);
});

it("rejects sample, wrong event, and missing permission", async () => {
  expect((await checkinTicketCodeAction("evt-1", "CONTOH")).success).toBe(false);
  expect((await checkinTicketCodeAction("evt-1", ticketCode + "\n")).success).toBe(false);
  expect((await checkinTicketCodeAction("evt-2", ticketCode)).success).toBe(false);
  vi.mocked(checkPermission).mockResolvedValueOnce(false);
  expect((await checkinTicketCodeAction("evt-1", ticketCode)).success).toBe(false);
  expect(checkins).toHaveLength(0);
});

it("records simultaneous scans once and returns the original timestamp", async () => {
  const scan = () => checkinTicketCodeAction("evt-1", ticketCode);
  const results = await Promise.all([scan(), scan()]);
  expect(results.every((result) => result.success)).toBe(true);
  expect(checkins).toMatchObject([{ method: "qr", registration_id: "reg-1", checked_in_by: "staff-1" }]);
  expect(results.filter((result) => result.alreadyCheckedIn)).toHaveLength(1);
  expect(results[0].checkedInAt).toBe(results[1].checkedInAt);
});

it("keeps manual check-in on the same attendance record", async () => {
  expect((await checkinEventParticipantAction("evt-1", "reg-1")).success).toBe(true);
  expect((await checkinTicketCodeAction("evt-1", ticketCode)).alreadyCheckedIn).toBe(true);
  expect(checkins).toMatchObject([{ method: "manual" }]);
});

it("rejects revoked tickets, cancelled events, and unauthenticated staff", async () => {
  tables.event_entitlements[0].status = "revoked";
  expect((await checkinTicketCodeAction("evt-1", ticketCode)).success).toBe(false);
  tables.event_entitlements[0].status = "granted";
  tables.event_registration_settings[0].status = "cancelled";
  expect((await checkinEventParticipantAction("evt-1", "reg-1")).success).toBe(false);
  tables.event_registration_settings[0].status = "published";
  vi.mocked(createClient).mockResolvedValueOnce({
    auth: { getUser: async () => ({ data: { user: null } }) },
  } as unknown as Awaited<ReturnType<typeof createClient>>);
  expect((await checkinTicketCodeAction("evt-1", ticketCode)).success).toBe(false);
  expect(checkins).toHaveLength(0);
});
