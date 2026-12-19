import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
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
function createMockSupabase({ failMemberUpdate = false } = {}) {
  let txStatus: "pending" | "paid" = "pending";
  let memberStatus: "pending" | "paid" = "pending";
  let notificationStatus: string | null = null;
  const rewards: any[] = [];
  const ledger: any[] = [];
  const deliveries = new Map<string, { status: string }>();

  const client: any = {
    _state: () => ({ txStatus, memberStatus, notificationStatus, rewards, ledger, deliveries }),
    rpc: vi.fn(async (fnName: string, params: any) => {
      if (fnName === "claim_payment_delivery") {
        const existing = deliveries.get(params.p_transaction_id);
        if (!existing) {
          deliveries.set(params.p_transaction_id, { status: "processing" });
          return { data: "claimed", error: null };
        }
        return { data: existing.status, error: null };
      }
      if (fnName === "settle_membership_payment") {
        if (failMemberUpdate) return { data: null, error: { message: "member update failed" } };
        if (txStatus === "paid") return { data: "paid", error: null };
        txStatus = "paid";
        memberStatus = "paid";
        return { data: "settled", error: null };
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
          update: (payload: { whatsapp_notification_status?: string }) => ({
            eq: async () => {
              if (payload.whatsapp_notification_status) {
                notificationStatus = payload.whatsapp_notification_status;
              }
              return { data: null, error: null };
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
    vi.stubEnv("SMTP_USER", "");
    vi.stubEnv("SMTP_PASS", "");
    vi.stubEnv("FONNTE_TOKEN", "test-token");
    vi.stubEnv("FONNTE_ADMIN_GROUP_ID", "120363000000000000@g.us");
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () =>
      Response.json({ status: true, id: ["test-delivery"] }),
    ));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("concurrent settlement activates the member and queues one group notification, reward, and ledger entry", async () => {
    const mockDb = createMockSupabase();

    const [res1, res2] = await Promise.all([
      settleTransaction({ txId: "tx-uuid-1", source: "poll", supabaseAdmin: mockDb }),
      settleTransaction({ txId: "tx-uuid-1", source: "webhook", supabaseAdmin: mockDb }),
    ]);

    const settledCount = [res1, res2].filter((r) => r.settled).length;
    expect(settledCount).toBe(1);

    const state = mockDb._state();
    expect(state.txStatus).toBe("paid");
    expect(state.memberStatus).toBe("paid");
    expect(state.notificationStatus).toBe("queued");
    const fonnteFetch = vi.mocked(fetch);
    expect(fonnteFetch).toHaveBeenCalledTimes(1);
    const [destination, request] = fonnteFetch.mock.calls[0];
    expect(destination).toBe("https://api.fonnte.com/send");
    const form = request?.body as URLSearchParams;
    expect(form.get("target")).toBe("120363000000000000@g.us");
    expect(form.get("message")).toContain("Member: Budi");
    expect(form.get("message")).toContain("Order ID: PK-AKAD-123");
    expect(form.get("message")).toContain("https://admin.panggungkreator.web.id/payment?order=PK-AKAD-123");
    expect(form.get("message")).not.toContain("budi@example.com");
    expect(state.rewards).toHaveLength(1);
    expect(state.ledger).toHaveLength(1);
    // 20% of pure subtotal 100000 (excluding 700 QRIS fee)
    expect(state.rewards[0].reward_amount).toBe(20000);
    expect(state.ledger[0].amount).toBe(20000);
  });

  it("records a provider rejection while retaining the paid transaction and member", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ status: false }));
    const mockDb = createMockSupabase();
    await expect(settleTransaction({ txId: "tx-uuid-1", source: "webhook", supabaseAdmin: mockDb }))
      .resolves.toMatchObject({ settled: true });
    expect(mockDb._state()).toMatchObject({
      txStatus: "paid", memberStatus: "paid", notificationStatus: "failed",
    });
  });

  it("keeps settlement active when the admin group bot is not configured", async () => {
    vi.stubEnv("FONNTE_TOKEN", "");
    const mockDb = createMockSupabase();
    await expect(settleTransaction({ txId: "tx-uuid-1", source: "webhook", supabaseAdmin: mockDb }))
      .resolves.toMatchObject({ settled: true });
    expect(mockDb._state()).toMatchObject({
      txStatus: "paid", memberStatus: "paid", notificationStatus: "not_configured",
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("does not send a notification when the atomic member update fails", async () => {
    const mockDb = createMockSupabase({ failMemberUpdate: true });
    await expect(settleTransaction({ txId: "tx-uuid-1", source: "webhook", supabaseAdmin: mockDb }))
      .resolves.toMatchObject({ settled: false });
    expect(mockDb._state()).toMatchObject({
      txStatus: "pending", memberStatus: "pending", notificationStatus: null,
    });
    expect(fetch).not.toHaveBeenCalled();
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
