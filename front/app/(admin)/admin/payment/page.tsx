import React from "react";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { getReferralCommissionSettingsAction } from "@/lib/actions/settings-actions";
import { calculateReferralCommission } from "@/lib/payments/referral-commission";
import { settleTransaction } from "@/lib/payments/settle";
import { redirect } from "next/navigation";
import PaymentClient, { type AdminPaymentTransaction } from "./PaymentClient";

export const dynamic = "force-dynamic";

export default async function PaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string | string[] }>;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: member } = await supabase
    .from("members")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!member || member.role !== "admin") {
    redirect("/myprofile");
  }

  const supabaseAdmin = createServiceRoleClient();

  const [{ data: rawTx }, { data: rawDeliveries }, referralSettings] = await Promise.all([
    supabaseAdmin
      .from("transactions")
      .select(`
        id,
        member_id,
        package_id,
        voucher_id,
        referral_code,
        referred_by_id,
        affiliate_code_used,
        commission_earned,
        referral_credit_used,
        order_id,
        status,
        gross_amount,
        discount_amount,
        payment_fee,
        unique_code,
        final_amount,
        payment_method,
        mayar_invoice_id,
        mayar_transaction_id,
        payment_link,
        last_checked_at,
        paid_at,
        expired_at,
        whatsapp_notification_status,
        metadata,
        created_at,
        members:member_id (
          full_name,
          stage_name,
          username,
          email,
          whatsapp_number,
          payment_status,
          membership_tier,
          created_at
        ),
        referrer:referred_by_id (
          id,
          full_name,
          stage_name,
          email
        ),
        packages (
          name,
          tier
        )
      `)
      .order("created_at", { ascending: false }),
    supabaseAdmin
      .from("payment_deliveries")
      .select("transaction_id, order_id, status, source, attempt_count, last_error, completed_at, updated_at"),
    getReferralCommissionSettingsAction(),
  ]);

  type DeliveryRow = {
    transaction_id: string;
    order_id: string | null;
    status: string;
    source: string;
    attempt_count: number | null;
    last_error: string | null;
    completed_at: string | null;
    updated_at: string | null;
  };

  type RawTxRow = Record<string, unknown> & {
    id: string;
    member_id: string;
    package_id: string | null;
    voucher_id: string | null;
    referral_code: string | null;
    referred_by_id: string | null;
    affiliate_code_used: string | null;
    commission_earned: number | null;
    referral_credit_used: number | null;
    order_id: string;
    status: string;
    gross_amount: number | null;
    discount_amount: number | null;
    payment_fee: number | null;
    unique_code: number | null;
    final_amount: number | null;
    payment_method: string | null;
    mayar_invoice_id: string | null;
    mayar_transaction_id: string | null;
    payment_link: string | null;
    last_checked_at: string | null;
    paid_at: string | null;
    expired_at: string | null;
    whatsapp_notification_status: AdminPaymentTransaction["whatsapp_notification_status"];
    metadata: Record<string, unknown> | null;
    created_at: string;
    members?: {
      full_name?: string | null;
      stage_name?: string | null;
      username?: string | null;
      email?: string | null;
      whatsapp_number?: string | null;
      payment_status?: string | null;
      membership_tier?: string | null;
      created_at?: string | null;
    } | null;
    referrer?: {
      id?: string;
      full_name?: string | null;
      stage_name?: string | null;
      email?: string | null;
    } | null;
    packages?: {
      name?: string | null;
      tier?: string | null;
    } | null;
  };

  const deliveryByOrderId = new Map<string, DeliveryRow>();
  const deliveryByMayarTxId = new Map<string, DeliveryRow>();
  for (const d of (rawDeliveries || []) as DeliveryRow[]) {
    if (d.order_id) deliveryByOrderId.set(d.order_id, d);
    if (d.transaction_id) deliveryByMayarTxId.set(d.transaction_id, d);
  }

  const transactions = (rawTx ?? []) as unknown as RawTxRow[];

  // Otomatis lunasi transaksi Free Payment (Rp 0 / Voucher 100%) yang masih berstatus pending
  const pendingFreeTxs = transactions.filter(
    (tx) => tx.status === "pending" && Number(tx.final_amount) === 0,
  );
  if (pendingFreeTxs.length > 0) {
    const settledIds = new Set<string>();
    const settledAtIso = new Date().toISOString();
    await Promise.all(
      pendingFreeTxs.map(async (tx) => {
        const res = await settleTransaction({
          txId: tx.id,
          source: "free_checkout",
          supabaseAdmin,
        });
        if (res.settled || res.alreadyPaid) {
          settledIds.add(tx.id);
        }
      }),
    );
    for (const tx of transactions) {
      if (settledIds.has(tx.id)) {
        tx.status = "paid";
        tx.paid_at = tx.paid_at || settledAtIso;
        if (tx.members) {
          tx.members.payment_status = "paid";
        }
        tx.metadata = {
          ...(tx.metadata || {}),
          settled_by: "free_checkout",
        };
      }
    }
  }
  const pendingReferralCodes = Array.from(new Set(transactions.flatMap((tx) => {
    const code = tx.referral_code || tx.affiliate_code_used;
    return tx.status === "pending" && code ? [code] : [];
  })));
  const codeRewards = new Map<string, number>();
  if (pendingReferralCodes.length) {
    const { data: referralCodes, error } = await supabaseAdmin
      .from("referral_codes")
      .select("code, default_reward")
      .in("code", pendingReferralCodes);

    if (error) console.error("[admin/payment] Gagal memuat komisi per kode:", error.code);
    for (const referral of referralCodes ?? []) {
      codeRewards.set(referral.code, Number(referral.default_reward) || 0);
    }
  }

  const formattedTransactions: AdminPaymentTransaction[] = transactions.map((tx) => {
    const delivery =
      (tx.mayar_transaction_id ? deliveryByMayarTxId.get(tx.mayar_transaction_id) : null) ||
      deliveryByOrderId.get(tx.id) ||
      null;
    const referralCode = tx.referral_code || tx.affiliate_code_used || null;
    const amounts = {
      gross: Number(tx.gross_amount) || 0,
      discount: Number(tx.discount_amount) || 0,
      final: Number(tx.final_amount) || 0,
      fee: Number(tx.payment_fee) || 0,
    };

    return {
      id: tx.id,
      member_id: tx.member_id,
      package_id: tx.package_id,
      voucher_id: tx.voucher_id,
      referral_code: referralCode,
      referred_by_id: tx.referred_by_id || null,
      commission_earned: Number(tx.commission_earned) || 0,
      estimated_commission: tx.status === "pending" && (referralCode || tx.referred_by_id)
        ? calculateReferralCommission(referralSettings, amounts, referralCode ? codeRewards.get(referralCode) : undefined)
        : null,
      referral_credit_used: Number(tx.referral_credit_used) || 0,
      referrer_name: tx.referrer?.stage_name || tx.referrer?.full_name || null,
      referrer_email: tx.referrer?.email || null,
      order_id: tx.order_id,
      status: tx.status,
      gross_amount: amounts.gross,
      discount_amount: amounts.discount,
      payment_fee: amounts.fee,
      unique_code: Number(tx.unique_code) || 0,
      final_amount: amounts.final,
      payment_method: tx.payment_method || "QRIS (Mayar)",
      mayar_invoice_id: tx.mayar_invoice_id || null,
      mayar_transaction_id: tx.mayar_transaction_id || null,
      payment_link: tx.payment_link || null,
      last_checked_at: tx.last_checked_at || null,
      paid_at: tx.paid_at || null,
      expired_at: tx.expired_at || null,
      created_at: tx.created_at,
      metadata: tx.metadata || null,
      whatsapp_notification_status: tx.whatsapp_notification_status,
      member_name: tx.members?.full_name || "MEMBER TERHAPUS",
      member_stage_name: tx.members?.stage_name || null,
      member_username: tx.members?.username || null,
      member_email: tx.members?.email || "",
      member_whatsapp: tx.members?.whatsapp_number || null,
      member_payment_status: tx.members?.payment_status || "pending",
      member_tier: tx.members?.membership_tier || "new_member",
      member_registered_at: tx.members?.created_at || tx.created_at,
      package_name: tx.packages?.name || "TIDAK ADA PAKET",
      package_tier: tx.packages?.tier || "membership",
      delivery: delivery
        ? {
            transaction_id: delivery.transaction_id,
            status: delivery.status,
            source: delivery.source,
            attempt_count: Number(delivery.attempt_count) || 0,
            last_error: delivery.last_error || null,
            completed_at: delivery.completed_at || null,
            updated_at: delivery.updated_at || null,
          }
        : null,
    };
  });

  const { order } = await searchParams;
  const selectedOrder = typeof order === "string" ? order.slice(0, 128) : "";

  return (
    <PaymentClient
      key={selectedOrder}
      initialTransactions={formattedTransactions}
      selectedOrder={selectedOrder}
    />
  );
}
