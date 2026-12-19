import { beforeEach, describe, expect, it, vi } from "vitest";
import { mayarFetch } from "../client";
import { getTransaction } from "../invoice";

vi.mock("../client", () => ({ mayarFetch: vi.fn() }));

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
