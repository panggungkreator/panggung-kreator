import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../route";
import { checkAndSettleMayarOrder } from "@/lib/payments/settle";
import { createServiceRoleClient } from "@/lib/supabase/service-role";

vi.mock("@/lib/payments/settle", () => ({ checkAndSettleMayarOrder: vi.fn() }));
vi.mock("@/lib/supabase/service-role", () => ({ createServiceRoleClient: vi.fn() }));

describe("Mayar payment webhook", () => {
  const findTransaction = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("MAYAR_WEBHOOK_SECRET", "test-webhook");
    const from = vi.fn(() => ({
      select: () => ({ eq: findTransaction }),
    }));
    vi.mocked(createServiceRoleClient).mockReturnValue(
      { from } as unknown as ReturnType<typeof createServiceRoleClient>,
    );
    findTransaction.mockReturnValue({
      maybeSingle: async () => ({ data: { id: "local-tx" }, error: null }),
    });
  });

  afterEach(() => vi.unstubAllEnvs());

  async function receive(event: string) {
    const request = new NextRequest("https://example.test/api/webhooks/mayar/test-webhook", {
      method: "POST",
      body: JSON.stringify({ event, data: { transactionId: "mayar-tx" } }),
    });
    return POST(request, { params: Promise.resolve({ secret: "test-webhook" }) });
  }

  it("settles the order associated with the webhook transaction ID", async () => {
    vi.mocked(checkAndSettleMayarOrder).mockResolvedValue({ status: "paid", checkedProvider: true });
    const response = await receive("payment.received");
    expect(response.status).toBe(200);
    expect(findTransaction).toHaveBeenCalledWith("mayar_transaction_id", "mayar-tx");
    expect(checkAndSettleMayarOrder).toHaveBeenCalledWith({
      orderIdOrTxId: "local-tx", source: "webhook", minGapSeconds: 0,
    });
  });

  it("returns a retryable response if the payment is still pending", async () => {
    vi.mocked(checkAndSettleMayarOrder).mockResolvedValue({ status: "pending", checkedProvider: true });
    const response = await receive("payment.received");
    expect(response.status).toBe(503);
  });

  it("acknowledges the Mayar test event without settling any order", async () => {
    expect((await receive("testing")).status).toBe(200);
    expect(createServiceRoleClient).not.toHaveBeenCalled();
  });
});
