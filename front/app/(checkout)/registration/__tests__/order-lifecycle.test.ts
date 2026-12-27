import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  applyOrderStatusTransition,
  createOrderPoller,
  getPollDelayMs,
  handleOrderCountdownZero,
  restoreSavedOrder,
} from "../useCheckoutOrder";
import { CompletionStep } from "../CompletionStep";
import { ORDER_STORAGE_KEY, type ActiveOrderState } from "../checkout-state";

const PENDING_ORDER: ActiveOrderState = {
  orderId: "PK-AKAD-7777",
  status: "pending",
  basePrice: 49000,
  discountAmount: 0,
  paymentFee: 343,
  finalAmount: 49343,
  uniqueCode: 0,
  paymentMethod: "QRIS (Mayar)",
  qrString: "000201",
  link: "https://mayar.id/pay/7777",
  expiredAt: "2026-12-27T12:00:00.000Z",
  packageName: "Membership Reguler",
  createdAtMs: 1_700_000_000_000,
};

afterEach(() => {
  vi.useRealTimers();
});

describe("RG-06 siklus hidup pesanan, polling, cleanup, restore, dan layar selesai", () => {
  it("status paid selalu menang dan tidak pernah diturunkan oleh respons expired yang datang terlambat", () => {
    const paid = applyOrderStatusTransition(PENDING_ORDER, "paid");
    expect(paid?.status).toBe("paid");
    expect(applyOrderStatusTransition(paid, "expired")?.status).toBe("paid");
    expect(applyOrderStatusTransition(paid, "pending")?.status).toBe("paid");
  });

  it("menghitung jeda polling 5 detik pada 2 menit pertama lalu 15 detik, dan berhenti saat paid/unmount", async () => {
    vi.useFakeTimers();
    expect(getPollDelayMs(30_000)).toBe(5_000);
    expect(getPollDelayMs(120_000)).toBe(5_000);
    expect(getPollDelayMs(120_001)).toBe(15_000);

    let callCount = 0;
    const statuses: string[] = [];
    const checkStatus = vi.fn(async () => {
      callCount += 1;
      if (callCount === 1) return { success: true, status: "pending" as const };
      return { success: true, status: "paid" as const };
    });

    const poller = createOrderPoller({
      orderId: PENDING_ORDER.orderId,
      createdAtMs: Date.now(),
      isDocumentHidden: () => false,
      checkStatus,
      onStatus: (status) => statuses.push(status),
    });

    poller.start();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(checkStatus).toHaveBeenCalledTimes(1);
    expect(statuses).toEqual(["pending"]);

    await vi.advanceTimersByTimeAsync(5_000);
    expect(checkStatus).toHaveBeenCalledTimes(2);
    expect(statuses).toEqual(["pending", "paid"]);

    // Setelah paid, timer berhenti dan tidak memanggil checkStatus lagi
    await vi.advanceTimersByTimeAsync(30_000);
    expect(checkStatus).toHaveBeenCalledTimes(2);
    poller.stop();
  });

  it("saat countdown 0 hanya menandai expired bila server mengonfirmasi expired; pending/gagal tidak menghapus storage", async () => {
    const removedKeys: string[] = [];
    const removeKey = (k: string) => removedKeys.push(k);

    const pendingRes = await handleOrderCountdownZero(
      PENDING_ORDER.orderId,
      async () => ({ success: true, status: "pending" }),
      removeKey
    );
    expect(pendingRes.outcome).toBe("still_pending");
    expect(removedKeys).toEqual([]);

    const failRes = await handleOrderCountdownZero(
      PENDING_ORDER.orderId,
      async () => ({ success: false }),
      removeKey
    );
    expect(failRes.outcome).toBe("failed");
    expect(removedKeys).toEqual([]);

    const paidRes = await handleOrderCountdownZero(
      PENDING_ORDER.orderId,
      async () => ({ success: true, status: "paid" }),
      removeKey
    );
    expect(paidRes.outcome).toBe("paid");
    expect(removedKeys).toEqual([ORDER_STORAGE_KEY]);

    removedKeys.length = 0;
    const expiredRes = await handleOrderCountdownZero(
      PENDING_ORDER.orderId,
      async () => ({ success: true, status: "expired" }),
      removeKey
    );
    expect(expiredRes.outcome).toBe("expired");
    expect(removedKeys).toEqual([ORDER_STORAGE_KEY]);
  });

  it("restoreSavedOrder memulihkan paid/pending dan mempertahankan kunci saat gagal sementara", async () => {
    const storage = new Map<string, string>([[ORDER_STORAGE_KEY, "PK-AKAD-7777"]]);
    const store = {
      getItem: (k: string) => storage.get(k) ?? null,
      removeItem: (k: string) => {
        storage.delete(k);
      },
    };

    const transientFail = await restoreSavedOrder(store, async () => ({
      success: false,
      error: "Gagal memuat status pesanan.",
    }));
    expect(transientFail.kind).toBe("error");
    expect(storage.get(ORDER_STORAGE_KEY)).toBe("PK-AKAD-7777");

    const paidRestore = await restoreSavedOrder(store, async () => ({
      success: true,
      data: {
        orderId: "PK-AKAD-7777",
        status: "paid",
        basePrice: 49000,
        discountAmount: 0,
        paymentFee: 343,
        finalAmount: 49343,
        uniqueCode: 0,
        paymentMethod: "QRIS (Mayar)",
        qrString: null,
        link: null,
        expiredAt: null,
        packageName: "Membership Reguler",
      },
    }));
    expect(paidRestore.kind).toBe("restored");
    if (paidRestore.kind === "restored") {
      expect(paidRestore.order.status).toBe("paid");
    }
    expect(storage.has(ORDER_STORAGE_KEY)).toBe(false);
  });

  it("merender CompletionStep dengan ringkasan pesanan, tombol grup WA jika ada, dan tautan /myprofile", () => {
    const html = renderToStaticMarkup(
      createElement(CompletionStep, {
        order: { ...PENDING_ORDER, status: "paid" },
      })
    );
    expect(html).toContain("Pembayaran berhasil");
    expect(html).toContain("PK-AKAD-7777");
    expect(html).toContain("49.343");
    expect(html).toContain('href="/myprofile"');
    expect(html).not.toContain("Gabung Grup WhatsApp Member");

    const htmlWithWa = renderToStaticMarkup(
      createElement(CompletionStep, {
        order: {
          ...PENDING_ORDER,
          status: "paid",
          whatsappGroupUrl: "https://chat.whatsapp.com/InviteCode123",
        },
        autoRedirectWa: true,
      })
    );
    expect(htmlWithWa).toContain('href="https://chat.whatsapp.com/InviteCode123"');
    expect(htmlWithWa).toContain("Gabung Grup WhatsApp Member");
    expect(htmlWithWa).toContain("Mengarahkan otomatis ke Grup WhatsApp Member dalam 3 detik");
  });
});
