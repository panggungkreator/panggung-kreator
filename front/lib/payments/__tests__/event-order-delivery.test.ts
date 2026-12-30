import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { checkEventPayment } from "../event-orders";

const { sendMail, getTransaction, createClient } = vi.hoisted(() => ({
  sendMail: vi.fn(),
  getTransaction: vi.fn(),
  createClient: vi.fn(),
}));

vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail }) } }));
vi.mock("@/lib/supabase/service-role", () => ({ createServiceRoleClient: createClient }));
vi.mock("@/lib/mayar/invoice", () => ({ getTransaction, createQrisInvoice: vi.fn() }));
vi.mock("@/lib/events/fulfillment", () => ({ processMembershipFulfillment: vi.fn(async () => ({})) }));

type Row = Record<string, unknown>;

function setUpOrder(initialStatus = "pending", rejectToken = false) {
  const order = {
    id: "ord-1", order_reference: "EVT-1", registration_id: "reg-1",
    event_id: "evt-1", ticket_type_id: "type-1", status: initialStatus,
    total_amount: initialStatus === "free" ? 0 : 75000,
  };
  const job = {
    id: "job-1", job_key: "confirm:ord-1:v1", order_id: "ord-1", registration_id: "reg-1",
    job_type: "send_confirmation", status: "queued", attempts: 0, max_attempts: 3,
    next_run_at: new Date().toISOString(), leased_until: null as string | null,
  };
  const tables: Record<string, Row[]> = {
    event_jobs: [job],
    event_orders: [order],
    event_payment_attempts: [{ id: "attempt-1", order_id: "ord-1", mayar_transaction_id: "tx-1", status: "pending" }],
    event_registrations: [{ id: "reg-1", event_id: "evt-1", full_name: "Rina", email_normalized: "rina@example.com", status: "confirmed" }],
    events: [{ id: "evt-1", title: "Workshop", event_date: "2027-01-15", start_time: "19:00", location: "Bandung" }],
    event_registration_settings: [{ event_id: "evt-1", slug: "kelas", status: "published", delivery_mode: "offline" }],
    event_ticket_types: [{ id: "type-1", event_id: "evt-1", name: "Umum" }],
    event_entitlements: [{ order_id: "ord-1", registration_id: "reg-1", entitlement_type: "ticket", ticket_code: "TKT-99887766", status: "granted" }],
    event_access_tokens: [],
  };
  createClient.mockReturnValue({
    from(table: string) {
      const filters: Array<(row: Row) => boolean> = [];
      let patch: Row | null = null;
      const run = () => {
        const matches = tables[table].filter((row) => filters.every((filter) => filter(row)));
        if (patch) matches.forEach((row) => Object.assign(row, patch));
        return matches.map((row) => ({ ...row }));
      };
      const query = {
        select: () => query,
        eq: (key: string, value: unknown) => { filters.push((row) => row[key] === value); return query; },
        lte: (key: string, value: string) => {
          filters.push((row) => typeof row[key] === "string" && row[key] <= value);
          return query;
        },
        update: (value: Row) => { patch = value; return query; },
        insert: async (rows: Row[]) => {
          if (rejectToken && table === "event_access_tokens") return { error: { message: "write failed" } };
          tables[table].push(...rows);
          return { error: null };
        },
        maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
        not: () => query,
        order: () => query,
        limit: async () => ({ data: run(), error: null }),
        then: (resolve: (value: object) => void) => resolve({ data: run(), error: null }),
      };
      return query;
    },
    rpc: vi.fn(async () => {
      const alreadyPaid = order.status === "paid";
      order.status = "paid";
      return { data: alreadyPaid ? "already_confirmed" : "confirmed", error: null };
    }),
  });
  return { job, order, tables };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-01-01T00:00:00Z"));
  vi.stubEnv("SMTP_HOST", "smtp.example.com");
  vi.stubEnv("SMTP_USER", "test@example.com");
  vi.stubEnv("SMTP_PASS", "test-password");
  getTransaction.mockResolvedValue({ status: "paid", amount: 75000, extraData: { orderId: "EVT-1" } });
  sendMail.mockResolvedValue({ messageId: "message-1" });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

it("claims a single job during simultaneous webhook and polling confirmations", async () => {
  const { job } = setUpOrder();
  const results = await Promise.all([checkEventPayment("ord-1", "webhook"), checkEventPayment("ord-1", "polling")]);
  expect(results.map((result) => result.status)).toEqual(["paid", "paid"]);
  expect(sendMail).toHaveBeenCalledTimes(1);
  expect(sendMail.mock.calls[0][0]).toMatchObject({
    to: "rina@example.com",
    text: expect.stringContaining("/acara/kelas/pesanan/ord-1?t="),
    attachments: [{ filename: "tiket.png", contentType: "image/png" }],
  });
  expect(job).toMatchObject({ status: "done", attempts: 1, provider_message_id: "message-1" });
});

it("preserves payment when SMTP fails and retries once due", async () => {
  const { job } = setUpOrder();
  sendMail.mockRejectedValueOnce(new Error("SMTP timeout"));
  expect((await checkEventPayment("ord-1", "webhook")).status).toBe("paid");
  expect(job.status).toBe("retry");
  await checkEventPayment("ord-1", "manual");
  expect(sendMail).toHaveBeenCalledTimes(1);
  vi.setSystemTime(Date.now() + 5 * 60_000);
  await checkEventPayment("ord-1", "manual");
  expect(sendMail).toHaveBeenCalledTimes(2);
  expect(job).toMatchObject({ status: "done", attempts: 2 });
});

it("claims an expired lease for a free ticket", async () => {
  const { job } = setUpOrder("free");
  Object.assign(job, { status: "processing", attempts: 1, leased_until: new Date(Date.now() + 120_000).toISOString() });
  await checkEventPayment("ord-1", "manual");
  expect(sendMail).not.toHaveBeenCalled();
  vi.setSystemTime(Date.now() + 120_000);
  expect((await checkEventPayment("ord-1", "manual")).status).toBe("free");
  expect(job).toMatchObject({ status: "done", attempts: 2 });
});

it("does not email pending, refunded, or unpaid orders", async () => {
  setUpOrder();
  getTransaction.mockResolvedValueOnce({ status: "pending" });
  expect((await checkEventPayment("ord-1", "polling")).status).toBe("pending");
  setUpOrder("refunded");
  await checkEventPayment("ord-1", "polling");
  expect(sendMail).not.toHaveBeenCalled();
  expect(getTransaction).toHaveBeenCalledTimes(1);
});

it("does not send when the access token could not be stored", async () => {
  const { job } = setUpOrder("free", true);
  expect((await checkEventPayment("ord-1", "manual")).status).toBe("free");
  expect(sendMail).not.toHaveBeenCalled();
  expect(job.status).toBe("retry");
});
