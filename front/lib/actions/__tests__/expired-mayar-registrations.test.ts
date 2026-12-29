import { beforeEach, describe, expect, it, vi } from "vitest";
import { revalidatePath } from "next/cache";
import { getTransaction } from "@/lib/mayar/invoice";
import { settleFromMayar } from "@/lib/payments/settle";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { cleanupExpiredMayarRegistrationsAction } from "../checkout-actions";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/mayar/invoice", () => ({ getTransaction: vi.fn() }));
vi.mock("@/lib/payments/settle", () => ({ settleFromMayar: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/service-role", () => ({ createServiceRoleClient: vi.fn() }));
vi.mock("../referral-actions", () => ({}));
vi.mock("../settings-actions", () => ({}));

const candidate = {
  id: "local-id",
  order_id: "PK-AKAD-1234567890-1234",
  status: "pending",
  final_amount: 500,
  mayar_transaction_id: "mayar-id",
  mayar_invoice_id: "invoice-id",
  payment_method: "QRIS (Mayar)",
};

const selection = {
  select: vi.fn().mockReturnThis(),
  like: vi.fn().mockReturnThis(),
  in: vi.fn().mockReturnThis(),
  is: vi.fn().mockReturnThis(),
  gt: vi.fn().mockReturnThis(),
  or: vi.fn(),
};
const deletion = {
  eq: vi.fn().mockReturnThis(),
  is: vi.fn().mockReturnThis(),
  select: vi.fn(),
};
const deleteRows = vi.fn(() => deletion);
const memberResult = vi.fn();

describe("cleanupExpiredMayarRegistrationsAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    memberResult.mockResolvedValue({ data: { role: "admin" } });
    vi.mocked(createClient).mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: "admin-id" } } }) },
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: memberResult }) }) }),
    } as unknown as Awaited<ReturnType<typeof createClient>>);
    vi.mocked(createServiceRoleClient).mockReturnValue({
      from: () => ({ ...selection, delete: deleteRows }),
    } as unknown as ReturnType<typeof createServiceRoleClient>);
    selection.or.mockResolvedValue({ data: [candidate] });
    deletion.select.mockResolvedValue({ data: [{ id: candidate.id }] });
  });

  it("deletes an expired QRIS order still unpaid at Mayar and refreshes the list", async () => {
    vi.mocked(getTransaction).mockResolvedValue({
      id: candidate.mayar_transaction_id, status: "unpaid", amount: 500, extraData: null,
    });

    await cleanupExpiredMayarRegistrationsAction();

    expect(selection.in).toHaveBeenCalledWith("status", ["pending", "expired"]);
    expect(selection.or).toHaveBeenCalledWith(expect.stringContaining("created_at.lte."));
    expect(deletion.eq).toHaveBeenCalledWith("status", "pending");
    expect(deletion.is).toHaveBeenCalledWith("paid_at", null);
    expect(deletion.eq).toHaveBeenCalledWith("mayar_transaction_id", candidate.mayar_transaction_id);
    expect(revalidatePath).toHaveBeenCalledWith("/admin/payment");
  });

  it.each(["paid", "processing", "offline"])("retains the order when Mayar reports %s", async (status) => {
    if (status === "offline") {
      vi.mocked(getTransaction).mockRejectedValue(new Error("Mayar unavailable"));
    } else {
      vi.mocked(getTransaction).mockResolvedValue({
        id: candidate.mayar_transaction_id, status, amount: 500, extraData: null,
      });
    }
    vi.mocked(settleFromMayar).mockResolvedValue({ settled: true });
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      await cleanupExpiredMayarRegistrationsAction();
      expect(deleteRows).not.toHaveBeenCalled();
      if (status === "paid") expect(settleFromMayar).toHaveBeenCalledOnce();
    } finally {
      errorLog.mockRestore();
    }
  });

  it("rejects cleanup requests from non-admins", async () => {
    memberResult.mockResolvedValue({ data: { role: "member" } });
    await cleanupExpiredMayarRegistrationsAction();
    expect(createServiceRoleClient).not.toHaveBeenCalled();
  });
});
