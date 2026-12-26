import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../route";
import { checkAndSettleMayarOrder } from "@/lib/payments/settle";
import {
  checkEventPayment,
  findEventOrderIdByMayarTransactionId,
} from "@/lib/payments/event-orders";
import { createServiceRoleClient } from "@/lib/supabase/service-role";

vi.mock("@/lib/payments/settle", () => ({ checkAndSettleMayarOrder: vi.fn() }));
vi.mock("@/lib/payments/event-orders", () => ({
  checkEventPayment: vi.fn(),
  findEventOrderIdByMayarTransactionId: vi.fn(),
}));
vi.mock("@/lib/supabase/service-role", () => ({ createServiceRoleClient: vi.fn() }));

describe("Mayar payment webhook", () => {
  const findTransaction = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("MAYAR_WEBHOOK_SECRET", "test-webhook");
    vi.mocked(findEventOrderIdByMayarTransactionId).mockResolvedValue(null);
    const from = vi.fn(() => ({
      select: () => ({ eq: findTransaction }),
    }));
    vi.mocked(createServiceRoleClient).mockReturnValue(
      { from } as unknown as ReturnType<typeof createServiceRoleClient>
    );
    findTransaction.mockReturnValue({
      maybeSingle: async () => ({ data: { id: "local-tx" }, error: null }),
    });
  });

  afterEach(() => vi.unstubAllEnvs());

  async function receive(event: string, data: Record<string, unknown> = { transactionId: "mayar-tx" }) {
    const request = new NextRequest("https://example.test/api/webhooks/mayar/test-webhook", {
      method: "POST",
      body: JSON.stringify({ event, data }),
    });
    return POST(request, { params: Promise.resolve({ secret: "test-webhook" }) });
  }

  it("settles the membership order associated with the webhook transaction ID", async () => {
    vi.mocked(checkAndSettleMayarOrder).mockResolvedValue({ status: "paid", checkedProvider: true });
    const response = await receive("payment.received");
    expect(response.status).toBe(200);
    expect(findTransaction).toHaveBeenCalledWith("mayar_transaction_id", "mayar-tx");
    expect(checkAndSettleMayarOrder).toHaveBeenCalledWith({
      orderIdOrTxId: "local-tx",
      source: "webhook",
      minGapSeconds: 0,
    });
    expect(checkEventPayment).not.toHaveBeenCalled();
  });

  it("AC-03.4: routes ticketed EVT payments by vendor transaction ID without touching membership settlement", async () => {
    vi.mocked(findEventOrderIdByMayarTransactionId).mockResolvedValue("evt-order-123");
    vi.mocked(checkEventPayment).mockResolvedValue({
      status: "paid",
      checkedProvider: true,
    });

    const response = await receive("payment.received", {
      transactionId: "mayar-evt-tx-1",
    });

    expect(response.status).toBe(200);
    expect(findEventOrderIdByMayarTransactionId).toHaveBeenCalledWith("mayar-evt-tx-1");
    expect(checkEventPayment).toHaveBeenCalledWith("evt-order-123", "webhook");
    expect(checkAndSettleMayarOrder).not.toHaveBeenCalled();
  });

  it("returns 503 if ticketed event payment is still pending on provider", async () => {
    vi.mocked(findEventOrderIdByMayarTransactionId).mockResolvedValue("evt-order-123");
    vi.mocked(checkEventPayment).mockResolvedValue({
      status: "pending",
      checkedProvider: true,
    });

    const response = await receive("payment.received", {
      transactionId: "mayar-evt-tx-pending",
    });

    expect(response.status).toBe(503);
  });

  it("returns a retryable response if the membership payment is still pending", async () => {
    vi.mocked(checkAndSettleMayarOrder).mockResolvedValue({ status: "pending", checkedProvider: true });
    const response = await receive("payment.received");
    expect(response.status).toBe(503);
  });

  it("acknowledges the Mayar test event without settling any order", async () => {
    expect((await receive("testing")).status).toBe(200);
    expect(createServiceRoleClient).not.toHaveBeenCalled();
  });
});
