import { beforeEach, expect, it, vi } from "vitest";
import { reserveAndCheckoutEventOrderAction } from "../event-order-actions";

const { from, rpc } = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/service-role", () => ({ createServiceRoleClient: () => ({ from, rpc }) }));
vi.mock("@/lib/actions/settings-actions", () => ({
  getPaymentFeeSettingsAction: async () => ({ mode: "flat", flatAmount: "1000", percentage: "0" }),
}));
vi.mock("@/lib/payments/event-orders", () => ({}));
vi.mock("@/lib/events/fulfillment", () => ({}));
vi.mock("@/lib/events/delivery", () => ({}));

function withRows(...results: { data: object | null; error?: object }[]) {
  for (const result of results) {
    const query = { select: () => query, eq: () => query, maybeSingle: async () => result };
    from.mockReturnValueOnce(query);
  }
}

beforeEach(() => {
  vi.resetAllMocks();
  rpc.mockResolvedValue({ data: [], error: null });
});

it("does not reserve when the persisted ticket price cannot be read", async () => {
  withRows({ data: null, error: { message: "Database read failed" } });
  expect((await reserveAndCheckoutEventOrderAction({ registrationId: "reg-1" })).success).toBe(false);
  expect(rpc).not.toHaveBeenCalled();
});

it("rejects totals above the integer limit using the configured fee", async () => {
  withRows({ data: { ticket_type_id: "type-1" } }, { data: { price: 2_147_483_647 } });
  expect((await reserveAndCheckoutEventOrderAction({ registrationId: "reg-1" })).success).toBe(false);
  expect(rpc).not.toHaveBeenCalled();
});
