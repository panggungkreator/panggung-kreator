import { describe, it, expect, vi, beforeEach } from "vitest";
import { settleFromMayar, settleTransaction } from "../settle";

vi.mock("@/lib/actions/settings-actions", () => ({
  getReferralCommissionSettingsAction: vi.fn().mockResolvedValue({
    mode: "percentage",
    percentage: "20",
    flatAmount: "10000",
  }),
}));

vi.mock("@/lib/actions/referral-actions", () => ({
  sendReferralRewardNotificationEmail: vi.fn().mockResolvedValue(undefined),
}));

/**
 * In-memory atomic mock of Supabase service role client to test concurrent settlement
 * idempotency (TESTING-GUIDE #2: two concurrent calls -> 1 reward, 1 ledger).
 */
function createMockSupabase() {
  let txStatus: "pending" | "paid" = "pending";
  const rewards: any[] = [];
  const ledger: any[] = [];
  const deliveries = new Map<string, { status: string }>();

  const client: any = {
    _state: () => ({ txStatus, rewards, ledger, deliveries }),
    rpc: vi.fn(async (fnName: string, params: any) => {
      if (fnName === "claim_payment_delivery") {
        const existing = deliveries.get(params.p_transaction_id);
        if (!existing) {
          deliveries.set(params.p_transaction_id, { status: "processing" });
          return { data: "claimed", error: null };
        }
        return { data: existing.status, error: null };
      }
      return { data: null, error: null };
    }),
    from: (table: string) => {
      if (table === "transactions") {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  id: "tx-uuid-1",
                  order_id: "PK-AKAD-123",
                  member_id: "member-1",
                  package_id: "pkg-1",
                  referral_code: "REF100",
                  referred_by_id: "referrer-1",
                  gross_amount: 100000,
                  discount_amount: 0,
                  payment_fee: 700,
                  final_amount: 100700,
                  status: txStatus,
                  metadata: {},
                  members: {
                    id: "member-1",
                    full_name: "Budi",
                    stage_name: "Budi",
                    email: "budi@example.com",
                    username: "budi123",
                    temporary_password: "Pass123!",
                  },
                  packages: { id: "pkg-1", name: "Advanced", tier: "membership" },
                },
                error: null,
              }),
            }),
          }),
          update: (payload: any) => ({
            eq: (_col1: string, _val1: any) => {
              const chain: any = {
                eq: (_col2: string, val2: any) => ({
                  select: async () => {
                    // Simulate atomic UPDATE ... WHERE id=$1 AND status='pending' RETURNING id
                    if (val2 === "pending" && payload.status === "paid") {
                      if (txStatus === "pending") {
                        txStatus = "paid";
                        return { data: [{ id: "tx-uuid-1" }], error: null };
                      }
                      return { data: [], error: null };
                    }
                    return { data: [], error: null };
                  },
                }),
              };
              // Also allow direct await for non-chained .eq() update (e.g. commission_earned)
              chain.then = (resolve: any) => resolve({ data: null, error: null });
              return chain;
            },
          }),
        };
      }

      if (table === "referral_codes") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { id: "rc-1", default_reward: 0, total_revenue: 0 },
                error: null,
              }),
            }),
          }),
          update: () => ({ eq: async () => ({ data: null, error: null }) }),
        };
      }

      if (table === "members") {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  id: "referrer-1",
                  full_name: "Ref Owner",
                  stage_name: "Ref Owner",
                  email: "ref@example.com",
                  commission_balance: 0,
                },
                error: null,
              }),
            }),
          }),
          update: () => ({ eq: async () => ({ data: null, error: null }) }),
        };
      }

      if (table === "referral_rewards") {
        return {
          insert: (row: any) => ({
            select: () => ({
              single: async () => {
                rewards.push(row);
                return { data: { id: `rw-${rewards.length}` }, error: null };
              },
            }),
          }),
        };
      }

      if (table === "commission_ledger") {
        return {
          insert: async (row: any) => {
            ledger.push(row);
            return { data: null, error: null };
          },
        };
      }

      if (table === "payment_deliveries") {
        return {
          update: (payload: any) => ({
            eq: async (_col: string, id: string) => {
              deliveries.set(id, { status: payload.status });
              return { data: null, error: null };
            },
          }),
        };
      }

      throw new Error(`Unexpected table: ${table}`);
    },
  };

  return client;
}

describe("settleTransaction & settleFromMayar", () => {
  beforeEach(() => {
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
  });

  it("concurrent settleTransaction calls record exactly 1 reward and 1 ledger entry", async () => {
    const mockDb = createMockSupabase();

    const [res1, res2] = await Promise.all([
      settleTransaction({ txId: "tx-uuid-1", source: "poll", supabaseAdmin: mockDb }),
      settleTransaction({ txId: "tx-uuid-1", source: "webhook", supabaseAdmin: mockDb }),
    ]);

    const settledCount = [res1, res2].filter((r) => r.settled).length;
    expect(settledCount).toBe(1);

    const state = mockDb._state();
    expect(state.txStatus).toBe("paid");
    expect(state.rewards).toHaveLength(1);
    expect(state.ledger).toHaveLength(1);
    // 20% of pure subtotal 100000 (excluding 700 QRIS fee)
    expect(state.rewards[0].reward_amount).toBe(20000);
    expect(state.ledger[0].amount).toBe(20000);
  });

  it("TR-21: rejects Mayar transaction if status is not paid, orderId mismatches, or amount mismatches", async () => {
    const mockDb = createMockSupabase();
    const localTx = { id: "tx-uuid-1", order_id: "PK-AKAD-123", final_amount: 100700 };

    const unpaid = await settleFromMayar({
      mayarTx: {
        id: "mayar-tx-1",
        status: "unpaid",
        amount: 100700,
        extraData: { orderId: "PK-AKAD-123" },
      },
      localTx,
      source: "poll",
      supabaseAdmin: mockDb,
    });
    expect(unpaid.settled).toBe(false);

    const wrongOrder = await settleFromMayar({
      mayarTx: {
        id: "mayar-tx-1",
        status: "paid",
        amount: 100700,
        extraData: { orderId: "OTHER-ORDER" },
      },
      localTx,
      source: "webhook",
      supabaseAdmin: mockDb,
    });
    expect(wrongOrder.settled).toBe(false);

    const wrongAmount = await settleFromMayar({
      mayarTx: {
        id: "mayar-tx-1",
        status: "paid",
        amount: 50000,
        extraData: { orderId: "PK-AKAD-123" },
      },
      localTx,
      source: "webhook",
      supabaseAdmin: mockDb,
    });
    expect(wrongAmount.settled).toBe(false);

    expect(mockDb._state().txStatus).toBe("pending");
    expect(mockDb._state().rewards).toHaveLength(0);
  });
});
