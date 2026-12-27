import { beforeEach, describe, expect, it, vi } from "vitest";
import { mayarFetch } from "../client";
import {
  createQrisInvoice,
  formatMayarCustomerName,
  getTransaction,
} from "../invoice";

vi.mock("../client", () => ({ mayarFetch: vi.fn() }));

describe("formatMayarCustomerName & createQrisInvoice", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("menempelkan nomor WA ter-normalisasi ke field nama untuk notifikasi Mayar", () => {
    expect(formatMayarCustomerName("RENDY IKSAN MAULANA", "+62 812-3456-7890")).toBe(
      "RENDY IKSAN MAULANA (081234567890)",
    );
    expect(formatMayarCustomerName("Budi", "081299998888")).toBe(
      "Budi (081299998888)",
    );
    expect(formatMayarCustomerName("Budi (081299998888)", "081299998888")).toBe(
      "Budi (081299998888)",
    );
    expect(formatMayarCustomerName("Budi", "")).toBe("Budi");
    expect(formatMayarCustomerName("Budi", "08000000000")).toBe("Budi");
  });

  it("mengirim nama dengan nomor WA dan field mobile ke POST /invoices/create", async () => {
    vi.mocked(mayarFetch).mockResolvedValue({
      id: "inv-1",
      transactionId: "tx-1",
      link: "https://mayar.id/pay/inv-1",
    });

    await createQrisInvoice({
      orderId: "PK-AKAD-999",
      name: "RENDY IKSAN MAULANA",
      email: "rendy@example.com",
      mobile: "6281234567890",
      amount: 100000,
      description: "Pendaftaran Membership",
      itemDescription: "Paket Membership",
      expiredAt: new Date("2026-12-28T10:00:00.000Z"),
    });

    expect(mayarFetch).toHaveBeenCalledTimes(1);
    const [, options] = vi.mocked(mayarFetch).mock.calls[0];
    const parsedBody = JSON.parse(String(options?.body));
    expect(parsedBody.name).toBe("RENDY IKSAN MAULANA (081234567890)");
    expect(parsedBody.mobile).toBe("081234567890");
  });
});

describe("getTransaction", () => {
  const order = { orderId: "PK-AKAD-123" };

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it.each([order, JSON.stringify(order)])(
    "preserves the order ID from Mayar extraData %j",
    async (extraData) => {
      const transaction = { id: "tx-1", status: "paid", amount: 100000 };
      vi.mocked(mayarFetch).mockResolvedValue({ ...transaction, extraData });

      await expect(getTransaction("tx-1")).resolves.toEqual({
        ...transaction,
        extraData: order,
      });
    },
  );

  it.each([null, undefined, "{", "[]", "123"])(
    "treats invalid or missing Mayar extraData %j as null",
    async (extraData) => {
      vi.mocked(mayarFetch).mockResolvedValue({ extraData });

      await expect(getTransaction("tx-1")).resolves.toMatchObject({
        extraData: null,
      });
    },
  );
});
