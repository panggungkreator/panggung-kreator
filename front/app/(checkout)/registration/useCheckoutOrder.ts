"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  checkPaymentStatusAction,
  expireAndCleanupOrderAction,
  getCheckoutOrderStateAction,
} from "@/lib/actions/checkout-actions";
import {
  LEGACY_ORDER_STORAGE_KEY,
  ORDER_STORAGE_KEY,
  type ActiveOrderState,
} from "./checkout-state";

export interface MinimalStorage {
  getItem: (key: string) => string | null;
  removeItem: (key: string) => void;
  setItem?: (key: string, value: string) => void;
}

export function applyOrderStatusTransition(
  order: ActiveOrderState | null,
  nextStatus: "pending" | "paid" | "expired",
  whatsappGroupUrl?: string | null
): ActiveOrderState | null {
  if (!order) return null;
  // Status paid adalah terminal yang selalu menang atas respons terlambat
  if (order.status === "paid") {
    if (whatsappGroupUrl && !order.whatsappGroupUrl) {
      return { ...order, whatsappGroupUrl };
    }
    return order;
  }
  if (order.status === "expired" && nextStatus === "pending") return order;
  if (order.status === nextStatus) return order;
  return {
    ...order,
    status: nextStatus,
    ...(nextStatus === "paid" && whatsappGroupUrl !== undefined
      ? { whatsappGroupUrl }
      : {}),
  };
}

export function getPollDelayMs(elapsedMs: number): number {
  return elapsedMs <= 2 * 60 * 1000 ? 5000 : 15000;
}

export interface OrderPollerOptions {
  orderId: string;
  createdAtMs: number;
  isDocumentHidden: () => boolean;
  checkStatus: (orderId: string) => Promise<{
    success: boolean;
    status?: "pending" | "paid" | "expired";
    whatsappGroupUrl?: string | null;
  }>;
  onStatus: (status: "pending" | "paid" | "expired", whatsappGroupUrl?: string | null) => void;
}

export function createOrderPoller(options: OrderPollerOptions) {
  let stopped = false;
  let inFlight = false;
  let timerId: ReturnType<typeof setTimeout> | null = null;

  const clearTimer = () => {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  };

  const runOnce = async () => {
    if (stopped || inFlight || options.isDocumentHidden()) return;
    inFlight = true;
    try {
      const res = await options.checkStatus(options.orderId);
      if (stopped) return;
      if (res.success && res.status) {
        options.onStatus(res.status, res.whatsappGroupUrl);
        if (res.status === "paid" || res.status === "expired") {
          stopped = true;
          clearTimer();
        }
      }
    } catch {
      // Abaikan error sementara agar siklus polling tetap bersih
    } finally {
      inFlight = false;
    }
  };

  const scheduleNext = () => {
    if (stopped) return;
    clearTimer();
    const delay = getPollDelayMs(Date.now() - options.createdAtMs);
    timerId = setTimeout(async () => {
      await runOnce();
      if (!stopped) {
        scheduleNext();
      }
    }, delay);
  };

  return {
    start() {
      if (stopped) return;
      scheduleNext();
    },
    triggerImmediate() {
      void runOnce();
    },
    stop() {
      stopped = true;
      clearTimer();
    },
  };
}

export type CountdownZeroOutcome =
  | { outcome: "paid"; whatsappGroupUrl?: string | null }
  | { outcome: "expired" }
  | { outcome: "still_pending" }
  | { outcome: "failed" };

export async function handleOrderCountdownZero(
  orderId: string,
  expireAction: (
    id: string
  ) => Promise<{
    success: boolean;
    status?: "paid" | "expired" | "pending";
    whatsappGroupUrl?: string | null;
  }>,
  removeStorageKey: (key: string) => void
): Promise<CountdownZeroOutcome> {
  try {
    const res = await expireAction(orderId);
    if (res.success && res.status === "paid") {
      removeStorageKey(ORDER_STORAGE_KEY);
      return { outcome: "paid", whatsappGroupUrl: res.whatsappGroupUrl };
    }
    if (res.success && res.status === "expired") {
      removeStorageKey(ORDER_STORAGE_KEY);
      return { outcome: "expired" };
    }
    if (res.success && res.status === "pending") {
      return { outcome: "still_pending" };
    }
    return { outcome: "failed" };
  } catch {
    return { outcome: "failed" };
  }
}

export type RestoreOrderResult =
  | { kind: "none" }
  | { kind: "restored"; order: ActiveOrderState }
  | { kind: "error"; orderId: string; message: string };

export async function restoreSavedOrder(
  storage: MinimalStorage | null,
  getOrderAction: typeof getCheckoutOrderStateAction
): Promise<RestoreOrderResult> {
  if (!storage) return { kind: "none" };

  try {
    storage.removeItem(LEGACY_ORDER_STORAGE_KEY);
  } catch {
    // Abaikan jika storage terbatas
  }

  let savedOrderId: string | null = null;
  try {
    savedOrderId = storage.getItem(ORDER_STORAGE_KEY);
  } catch {
    return { kind: "none" };
  }

  if (!savedOrderId || !savedOrderId.trim()) {
    return { kind: "none" };
  }

  try {
    const res = await getOrderAction(savedOrderId.trim());
    if (res.success && res.data) {
      if (res.data.status === "paid" || res.data.status === "expired") {
        try {
          storage.removeItem(ORDER_STORAGE_KEY);
        } catch {
          // Abaikan
        }
      }

      return {
        kind: "restored",
        order: {
          orderId: res.data.orderId,
          status: res.data.status,
          basePrice: res.data.basePrice,
          discountAmount: res.data.discountAmount,
          paymentFee: res.data.paymentFee,
          finalAmount: res.data.finalAmount,
          uniqueCode: res.data.uniqueCode,
          paymentMethod: res.data.paymentMethod,
          qrString: res.data.qrString,
          link: res.data.link,
          expiredAt: res.data.expiredAt,
          packageName: res.data.packageName,
          createdAtMs: Date.now(),
          whatsappGroupUrl: res.data.whatsappGroupUrl ?? null,
        },
      };
    }

    // Tidak menghapus ORDER_STORAGE_KEY secara sepihak karena server belum membedakan
    // galat sementara vs order kedaluwarsa lewat kode terstruktur.
    return {
      kind: "error",
      orderId: savedOrderId.trim(),
      message:
        res.error ||
        "Status pesanan sebelumnya belum dapat dipulihkan. Kamu dapat memeriksa ulang atau memulai pendaftaran baru.",
    };
  } catch {
    return {
      kind: "error",
      orderId: savedOrderId.trim(),
      message: "Koneksi terganggu saat memulihkan pesanan sebelumnya.",
    };
  }
}

function getBrowserStorage(): MinimalStorage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function safeSavePendingOrderId(orderId: string) {
  try {
    getBrowserStorage()?.setItem?.(ORDER_STORAGE_KEY, orderId);
  } catch {
    // Abaikan jika localStorage diblokir
  }
}

export function safeRemovePendingOrderId() {
  try {
    getBrowserStorage()?.removeItem(ORDER_STORAGE_KEY);
  } catch {
    // Abaikan jika localStorage diblokir
  }
}

export function useCheckoutOrder() {
  const [restoring, setRestoring] = useState(true);
  const [restoreError, setRestoreError] = useState<{
    orderId: string;
    message: string;
  } | null>(null);
  const [activeOrder, setActiveOrder] = useState<ActiveOrderState | null>(null);
  const [remainingMs, setRemainingMs] = useState(0);
  const [liveStatusMessage, setLiveStatusMessage] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [autoRedirectWa, setAutoRedirectWa] = useState(false);

  const activeOrderIdRef = useRef<string | null>(null);
  useEffect(() => {
    activeOrderIdRef.current = activeOrder?.orderId ?? null;
  }, [activeOrder?.orderId]);

  const runRestore = useCallback(async () => {
    setRestoring(true);
    setRestoreError(null);
    const result = await restoreSavedOrder(getBrowserStorage(), getCheckoutOrderStateAction);
    if (result.kind === "restored") {
      setActiveOrder(result.order);
      if (result.order.status === "paid") {
        setLiveStatusMessage("Pembayaran telah terkonfirmasi.");
      }
    } else if (result.kind === "error") {
      setRestoreError({ orderId: result.orderId, message: result.message });
    }
    setRestoring(false);
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      const result = await restoreSavedOrder(getBrowserStorage(), getCheckoutOrderStateAction);
      if (!active) return;
      if (result.kind === "restored") {
        setActiveOrder(result.order);
        if (result.order.status === "paid") {
          setLiveStatusMessage("Pembayaran telah terkonfirmasi.");
        }
      } else if (result.kind === "error") {
        setRestoreError({ orderId: result.orderId, message: result.message });
      }
      setRestoring(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const applyStatusForOrder = useCallback(
    (
      orderId: string,
      status: "pending" | "paid" | "expired",
      whatsappGroupUrl?: string | null
    ) => {
      if (activeOrderIdRef.current !== orderId) return;
      if (status === "paid") {
        safeRemovePendingOrderId();
        setStatusNote("");
        setLiveStatusMessage("Pembayaran berhasil dikonfirmasi.");
        if (whatsappGroupUrl) {
          setAutoRedirectWa(true);
        }
      } else if (status === "expired") {
        safeRemovePendingOrderId();
        setStatusNote("");
        setLiveStatusMessage("Waktu pembayaran telah berakhir.");
      }
      setActiveOrder((prev) => {
        if (!prev || prev.orderId !== orderId) return prev;
        return applyOrderStatusTransition(prev, status, whatsappGroupUrl);
      });
    },
    []
  );

  // Single countdown + expiry cleanup effect
  const orderId = activeOrder?.orderId ?? null;
  const orderStatus = activeOrder?.status ?? null;
  const orderExpiredAt = activeOrder?.expiredAt ?? null;
  const orderCreatedAtMs = activeOrder?.createdAtMs ?? 0;

  useEffect(() => {
    if (!orderId || orderStatus !== "pending" || !orderExpiredAt) return;

    const expiryMs = new Date(orderExpiredAt).getTime();
    if (Number.isNaN(expiryMs)) return;

    let cancelled = false;
    let cleanupTriggered = false;

    const tick = () => {
      const diff = Math.max(0, expiryMs - Date.now());
      setRemainingMs(diff);

      if (diff === 0 && !cleanupTriggered) {
        cleanupTriggered = true;
        void (async () => {
          const res = await handleOrderCountdownZero(
            orderId,
            expireAndCleanupOrderAction,
            () => safeRemovePendingOrderId()
          );
          if (cancelled || activeOrderIdRef.current !== orderId) return;
          if (res.outcome === "paid") {
            applyStatusForOrder(orderId, "paid", res.whatsappGroupUrl);
          } else if (res.outcome === "expired") {
            applyStatusForOrder(orderId, "expired");
          } else {
            setStatusNote(
              "Waktu perangkat telah habis, tetapi server belum mengonfirmasi kedaluwarsa. Klik Cek status pembayaran untuk memastikan status akhir."
            );
          }
        })();
      }
    };

    const initialTimer = window.setTimeout(tick, 0);
    const intervalId = window.setInterval(tick, 1000);
    return () => {
      cancelled = true;
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
    };
  }, [orderId, orderStatus, orderExpiredAt, applyStatusForOrder]);

  // Single polling + visibility listener effect
  useEffect(() => {
    if (!orderId || orderStatus !== "pending") return;

    const poller = createOrderPoller({
      orderId,
      createdAtMs: orderCreatedAtMs,
      isDocumentHidden: () => typeof document !== "undefined" && document.hidden,
      checkStatus: checkPaymentStatusAction,
      onStatus: (status, whatsappGroupUrl) =>
        applyStatusForOrder(orderId, status, whatsappGroupUrl),
    });

    poller.start();

    const handleVisibility = () => {
      if (typeof document !== "undefined" && !document.hidden) {
        poller.triggerImmediate();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      poller.stop();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [orderId, orderStatus, orderCreatedAtMs, applyStatusForOrder]);

  const checkStatusNow = useCallback(async () => {
    if (!orderId || isCheckingStatus) return;
    setIsCheckingStatus(true);
    setStatusNote("");
    try {
      const res = await checkPaymentStatusAction(orderId);
      if (activeOrderIdRef.current !== orderId) return;
      if (res.success && res.status) {
        applyStatusForOrder(orderId, res.status, res.whatsappGroupUrl);
        if (res.status === "pending") {
          setStatusNote("Status masih menunggu pembayaran.");
        }
      } else {
        setStatusNote(res.error || "Belum dapat memeriksa status pembayaran. Coba lagi sebentar.");
      }
    } catch {
      setStatusNote("Koneksi terganggu saat memeriksa status pembayaran.");
    } finally {
      setIsCheckingStatus(false);
    }
  }, [orderId, isCheckingStatus, applyStatusForOrder]);

  const setNewOrder = useCallback((order: ActiveOrderState) => {
    setRestoreError(null);
    setStatusNote("");
    setActiveOrder(order);
    if (order.status === "pending") {
      safeSavePendingOrderId(order.orderId);
      setLiveStatusMessage("Pesanan dibuat. Silakan selesaikan pembayaran.");
    } else if (order.status === "paid") {
      safeRemovePendingOrderId();
      setLiveStatusMessage("Pendaftaran dan pembayaran berhasil dikonfirmasi.");
      if (order.whatsappGroupUrl) {
        setAutoRedirectWa(true);
      }
    }
  }, []);

  const clearOrderAndRestart = useCallback(() => {
    safeRemovePendingOrderId();
    setRestoreError(null);
    setStatusNote("");
    setActiveOrder(null);
    setLiveStatusMessage("");
    setAutoRedirectWa(false);
  }, []);

  return {
    restoring,
    restoreError,
    activeOrder,
    setActiveOrder,
    remainingMs,
    liveStatusMessage,
    statusNote,
    isCheckingStatus,
    autoRedirectWa,
    runRestore,
    checkStatusNow,
    setNewOrder,
    clearOrderAndRestart,
  };
}
