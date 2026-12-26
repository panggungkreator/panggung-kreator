"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { pollEventOrderStatusAction } from "@/lib/actions/event-order-actions";

interface OrderStatusClientProps {
  orderId: string;
  paymentUrl?: string | null;
}

export function OrderStatusClient({
  orderId,
  paymentUrl,
}: OrderStatusClientProps) {
  const router = useRouter();
  const [checking, setChecking] = useState(false);

  const handleCheckStatus = async () => {
    setChecking(true);
    try {
      const res = await pollEventOrderStatusAction(orderId);
      if (res.status === "paid" || res.status === "free") {
        toast.success("Pembayaran terverifikasi! Tiket Anda sudah aktif.");
        router.refresh();
      } else if (res.status === "review") {
        toast.info("Pembayaran diterima dan sedang ditinjau oleh petugas.");
        router.refresh();
      } else {
        toast.info("Pembayaran masih menunggu konfirmasi.");
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-3 pt-4 border-t border-current/15">
      {paymentUrl && (
        <a
          href={paymentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-3.5 px-5 bg-[#2c2c2c] text-white dark:bg-white dark:text-[#2c2c2c] text-xs font-bold uppercase tracking-[0.2em] flex items-center justify-center gap-2"
        >
          <span>Bayar dengan QRIS Mayar</span>
          <ExternalLink size={14} />
        </a>
      )}
      <button
        type="button"
        disabled={checking}
        onClick={handleCheckStatus}
        className="w-full py-3 px-5 border border-current/30 text-xs font-bold uppercase tracking-[0.18em] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
      >
        {checking ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <RefreshCw size={14} />
        )}
        <span>Cek Status Pembayaran</span>
      </button>
    </div>
  );
}
