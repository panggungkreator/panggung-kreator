import "server-only";

import nodemailer from "nodemailer";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { getTransaction, type MayarTransactionDetail } from "@/lib/mayar/invoice";
import { MayarError } from "@/lib/mayar/client";
import { getReferralCommissionSettingsAction } from "@/lib/actions/settings-actions";
import { sendReferralRewardNotificationEmail } from "@/lib/actions/referral-actions";
import { notifyAdminGroupPaymentPaid } from "@/lib/notifications/whatsapp-admin";
import { resolveMembershipGroupInvite } from "./membership-whatsapp";
import { triggerMembershipOnboarding } from "./membership-onboarding";
import { calculateReferralCommission } from "./referral-commission";

export type SettlementSource = "webhook" | "poll" | "admin_check" | "free_checkout";

export interface SettleTransactionResult {
  settled: boolean;
  alreadyPaid?: boolean;
  rewardRecorded?: boolean;
  rewardAmount?: number;
  referrerName?: string | null;
  error?: string;
}

export interface CheckAndSettleResult {
  status: "pending" | "paid" | "expired" | "not_found";
  checkedProvider: boolean;
  settled?: boolean;
  rateLimited?: boolean;
  error?: string;
}

/**
 * Single idempotent settlement function (TR-22).
 * Gate 1: update the pending transaction and activate its member atomically.
 * Gate 2: UNIQUE (transaction_id) on referral_rewards prevents duplicate rewards/ledger.
 */
export async function settleTransaction({
  txId,
  source,
  supabaseAdmin = createServiceRoleClient(),
}: {
  txId: string;
  source: SettlementSource;
  supabaseAdmin?: ReturnType<typeof createServiceRoleClient>;
}): Promise<SettleTransactionResult> {
  const nowStr = new Date().toISOString();

  const { data: existingTx, error: fetchTxError } = await supabaseAdmin
    .from("transactions")
    .select(`
      id,
      order_id,
      member_id,
      package_id,
      referral_code,
      affiliate_code_used,
      referred_by_id,
      gross_amount,
      discount_amount,
      payment_fee,
      final_amount,
      status,
      members:member_id (
        id,
        full_name,
        stage_name,
        email,
        whatsapp_number,
        username,
        temporary_password,
        referred_by,
        referred_by_member_id
      ),
      packages:package_id (
        name
      )
    `)
    .eq("id", txId)
    .single();

  if (fetchTxError || !existingTx) {
    console.error("[settleTransaction] Transaksi tidak ditemukan:", txId);
    return { settled: false, error: "Transaksi tidak ditemukan." };
  }

  if (existingTx.status === "paid") {
    return { settled: false, alreadyPaid: true };
  }

  type PayingMemberRow = {
    id: string;
    full_name?: string | null;
    stage_name?: string | null;
    email?: string | null;
    whatsapp_number?: string | null;
    username?: string | null;
    temporary_password?: string | null;
    referred_by?: string | null;
    referred_by_member_id?: string | null;
  };
  type PackageRow = {
    name?: string | null;
  };
  type ReferrerRow = {
    id: string;
    full_name?: string | null;
    stage_name?: string | null;
    email?: string | null;
    commission_balance?: number | null;
  };

  const payingMember = existingTx.members as unknown as PayingMemberRow | null;
  const pkg = existingTx.packages as unknown as PackageRow | null;

  const referralCode = existingTx.referral_code || existingTx.affiliate_code_used;

  // Resolve Referrer ID
  let referrerId: string | null = existingTx.referred_by_id;

  if (!referrerId && payingMember) {
    referrerId = payingMember.referred_by || payingMember.referred_by_member_id || null;
  }

  if (!referrerId && referralCode) {
    const { data: rc } = await supabaseAdmin
      .from("referral_codes")
      .select("owner_member_id")
      .eq("code", referralCode)
      .maybeSingle();

    if (rc?.owner_member_id) {
      referrerId = rc.owner_member_id;
    } else {
      const { data: refMem } = await supabaseAdmin
        .from("members")
        .select("id")
        .or(`affiliate_code.eq.${referralCode},my_referral_code.eq.${referralCode}`)
        .maybeSingle();
      if (refMem?.id) {
        referrerId = refMem.id;
      }
    }
  }

  const { data: paymentState, error: paymentError } = await supabaseAdmin.rpc(
    "settle_membership_payment",
    {
      p_transaction_id: txId,
      p_source: source,
      p_referrer_id: referrerId,
    },
  );

  if (paymentError) {
    console.error("[settleTransaction] Gagal menyimpan pelunasan:", paymentError.message);
    return { settled: false, error: "Gagal menyimpan status pembayaran dan member." };
  }

  if (paymentState !== "settled") {
    return paymentState === "paid"
      ? { settled: false, alreadyPaid: true }
      : { settled: false, error: "Transaksi sudah tidak menunggu pembayaran." };
  }

  const memberName = payingMember?.full_name || payingMember?.stage_name || "Kreator";
  const notification = await notifyAdminGroupPaymentPaid({
    orderId: existingTx.order_id,
    memberName,
    packageName: pkg?.name || "Panggung Kreator Membership",
    finalAmount: Number(existingTx.final_amount) || 0,
  });
  const { error: notificationError } = await supabaseAdmin
    .from("transactions")
    .update({
      whatsapp_notification_status: notification.status,
      whatsapp_notification_id: notification.messageId,
    })
    .eq("id", txId);

  if (notificationError) {
    console.error("[settleTransaction] Gagal mencatat notifikasi WhatsApp:", notificationError.message);
  }

  // WA-01 & WA-02: Kirim undangan WA member & email internal admin sekali per aktivasi (idempoten, gagal tidak membatalkan hak member)
  if (payingMember?.id) {
    await triggerMembershipOnboarding({
      activationKey: `tx:${txId}`,
      sourceType: "membership_checkout",
      sourceReference: existingTx.order_id,
      memberId: payingMember.id,
      memberName,
      whatsappNumber: payingMember.whatsapp_number,
      amount: Number(existingTx.final_amount) || 0,
      waOptIn: true,
      supabaseAdmin,
    }).catch((err) => {
      console.warn("[settleTransaction] Onboarding WA/email warning:", err);
    });
  }

  // Calculate referral reward from pure product subtotal (excluding QRIS payment fee)
  let cleanRewardAmount = 0;
  if (referrerId || referralCode) {
    const settings = await getReferralCommissionSettingsAction();

    let customReward = 0;
    if (referralCode) {
      const { data: rc } = await supabaseAdmin
        .from("referral_codes")
        .select("default_reward")
        .eq("code", referralCode)
        .maybeSingle();
      if (rc?.default_reward && Number(rc.default_reward) > 0) {
        customReward = Number(rc.default_reward);
      }
    }

    cleanRewardAmount = calculateReferralCommission(settings, {
      gross: Number(existingTx.gross_amount) || 0,
      discount: Number(existingTx.discount_amount) || 0,
      final: Number(existingTx.final_amount) || 0,
      fee: Number(existingTx.payment_fee) || 0,
    }, customReward);
  }

  // Update commission_earned & referred_by_id on transactions
  if (cleanRewardAmount > 0 || (referrerId && !existingTx.referred_by_id)) {
    await supabaseAdmin
      .from("transactions")
      .update({
        commission_earned: cleanRewardAmount,
        referred_by_id: referrerId || existingTx.referred_by_id,
      })
      .eq("id", txId);
  }

  // Record referral reward & commission ledger (protected by UNIQUE transaction_id)
  let referrerMember: ReferrerRow | null = null;
  let newReferrerBalance = 0;

  if (referrerId) {
    const { data: refUser } = await supabaseAdmin
      .from("members")
      .select("id, full_name, stage_name, email, commission_balance")
      .eq("id", referrerId)
      .single();

    if (refUser) {
      referrerMember = refUser;
      const currentBalance = Number(refUser.commission_balance || 0);
      newReferrerBalance = currentBalance + cleanRewardAmount;

      let referralCodeId: string | null = null;
      if (referralCode) {
        const { data: rc } = await supabaseAdmin
          .from("referral_codes")
          .select("id, total_revenue")
          .eq("code", referralCode)
          .maybeSingle();

        if (rc) {
          referralCodeId = rc.id;
          await supabaseAdmin
            .from("referral_codes")
            .update({
              total_revenue:
                Number(rc.total_revenue || 0) +
                Math.max(0, Number(existingTx.final_amount || 0) - Number(existingTx.payment_fee || 0)),
              updated_at: nowStr,
            })
            .eq("id", rc.id);
        }
      }

      const { data: rewardRecord, error: rewardErr } = await supabaseAdmin
        .from("referral_rewards")
        .insert({
          transaction_id: txId,
          referral_code_id: referralCodeId,
          referrer_id: refUser.id,
          referred_id: existingTx.member_id,
          reward_amount: cleanRewardAmount,
          status: "confirmed",
          confirmed_by: null,
          confirmed_at: nowStr,
          notes:
            source === "free_checkout"
              ? "Otomatis via Free Payment (Voucher 100%)"
              : `Otomatis via Mayar (${source})`,
        })
        .select("id")
        .single();

      if (rewardErr) {
        console.error("[settleTransaction] Gagal mencatat referral_rewards:", rewardErr.message);
      } else if (cleanRewardAmount > 0) {
        await supabaseAdmin
          .from("members")
          .update({ commission_balance: newReferrerBalance })
          .eq("id", refUser.id);

        await supabaseAdmin.from("commission_ledger").insert({
          member_id: refUser.id,
          type: "pending",
          amount: cleanRewardAmount,
          balance_after: newReferrerBalance,
          source: "referral_reward",
          reference_id: rewardRecord?.id || txId,
          description: `Komisi referral dari pendaftaran ${payingMember?.full_name || "member"}`,
          created_by: null,
        });

        if (refUser.email) {
          sendReferralRewardNotificationEmail({
            recipientEmail: refUser.email,
            recipientName: refUser.stage_name || refUser.full_name || "Kreator",
            referralCode: referralCode || "KODE REFERRAL",
            newMemberName: payingMember?.full_name || "Member Baru",
            packageName: pkg?.name || "Akademi Membership",
            finalAmount: Number(existingTx.final_amount || 0),
            rewardAmount: cleanRewardAmount,
            newBalance: newReferrerBalance,
          }).catch((err) =>
            console.error("[settleTransaction] Gagal kirim email reward:", err),
          );
        }
      }
    }
  }

  // Send login credentials email to newly activated member (NFR-07: email failure does not fail settlement)
  if (payingMember?.email && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      let finalPassword = payingMember.temporary_password;

      if (!finalPassword) {
        finalPassword = `Panggung${Math.floor(1000 + Math.random() * 9000)}!`;
        try {
          await supabaseAdmin.auth.admin.updateUserById(payingMember.id, {
            password: finalPassword,
          });
          await supabaseAdmin
            .from("members")
            .update({ temporary_password: finalPassword })
            .eq("id", payingMember.id);
        } catch (passErr) {
          console.warn("[settleTransaction] Gagal update password member:", passErr);
        }
      }

      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: parseInt(process.env.SMTP_PORT || "465", 10),
        secure: process.env.SMTP_SECURE === "false" ? false : true,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      const appUrl =
        process.env.NEXT_PUBLIC_SITE_URL ||
        process.env.NEXT_PUBLIC_APP_URL ||
        "https://panggungkreator.web.id";
      const loginUrl = `${appUrl.replace(/\/+$/, "")}/login`;
      const memberName = payingMember.stage_name || payingMember.full_name || "Kreator";
      const memberUsername = payingMember.username || payingMember.email;
      const memberGroupInviteUrl = await resolveMembershipGroupInvite();

      await transporter.sendMail({
        from: `"Panggung Kreator" <${process.env.SMTP_USER}>`,
        to: payingMember.email,
        subject: "Pembayaran Berhasil & Kredensial Akun - Panggung Kreator",
        html: `
          <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; background-color: #f8fafc; padding: 20px;">
            <div style="background-color: #18181b; color: #ffffff; padding: 28px 24px; text-align: center; border-radius: 12px 12px 0 0;">
              <h1 style="margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; text-transform: uppercase;">
                Panggung Kreator
              </h1>
              <p style="margin: 6px 0 0 0; font-size: 13px; color: #a1a1aa;">
                Pembayaran Berhasil & Akses Akun Akademi
              </p>
            </div>

            <div style="background-color: #ffffff; padding: 28px 24px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
              <h2 style="color: #bc151b; margin-top: 0; font-size: 18px;">Selamat, Pembayaran Anda Berhasil! 🎉</h2>
              <p style="font-size: 15px; color: #334155; margin-top: 0;">
                Halo <strong>${memberName}</strong>,
              </p>
              <p style="font-size: 14px; color: #475569; line-height: 1.6;">
                ${source === "free_checkout" || Number(existingTx.final_amount) === 0 ? "Pendaftaran Anda" : "Pembayaran QRIS Anda"} untuk bergabung di <strong>Panggung Kreator Akademi</strong> telah terverifikasi secara otomatis. Akun Anda kini telah aktif sepenuhnya. Berikut kredensial untuk login ke platform:
              </p>

              <div style="background-color: #f1f5f9; border: 1px solid #cbd5e1; padding: 20px; border-radius: 8px; margin: 24px 0;">
                <div style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px;">
                  🔑 KREDENSIAL LOGIN ANDA
                </div>
                <table style="width: 100%; border-collapse: collapse; font-family: monospace; font-size: 14px;">
                  <tr>
                    <td style="width: 100px; color: #64748b; padding: 6px 0; font-weight: 600;">Email:</td>
                    <td style="color: #0f172a; padding: 6px 0; font-weight: 700;">${payingMember.email}</td>
                  </tr>
                  <tr>
                    <td style="width: 100px; color: #64748b; padding: 6px 0; font-weight: 600;">Username:</td>
                    <td style="color: #0f172a; padding: 6px 0; font-weight: 700;">${memberUsername}</td>
                  </tr>
                  <tr>
                    <td style="width: 100px; color: #64748b; padding: 6px 0; font-weight: 600;">Password:</td>
                    <td style="color: #0f172a; padding: 6px 0; font-weight: 700;">${finalPassword}</td>
                  </tr>
                </table>
              </div>

              <div style="text-align: center; margin: 24px 0;">
                <a href="${loginUrl}" style="background-color: #0f172a; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: 700; font-size: 14px; display: inline-block;">
                  Masuk ke Akun Saya &rarr;
                </a>
              </div>

              <div style="margin: 28px 0; padding: 20px; background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; text-align: center;">
                <p style="margin: 0 0 12px 0; font-size: 14px; font-weight: 600; color: #166534;">
                  Akses Grup WhatsApp Panggung Kreator tersedia untuk member aktif.
                </p>
                <a href="${memberGroupInviteUrl ?? loginUrl}" style="background-color: #25d366; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px; display: inline-block;">
                  ${memberGroupInviteUrl ? "Gabung ke Grup WhatsApp" : "Buka Akun Membership"}
                </a>
              </div>

              <p style="font-size: 13px; color: #64748b; margin-top: 25px; border-top: 1px solid #e2e8f0; padding-top: 15px;">
                Jika Anda mengalami kendala atau membutuhkan bantuan, silakan balas email ini untuk menghubungi tim support kami.
              </p>

              <p style="margin-top: 20px; font-size: 13px; color: #334155;">
                Salam hangat,<br/>
                <strong>Tim Panggung Kreator</strong>
              </p>
            </div>
          </div>
        `,
      });
    } catch (emailErr) {
      console.error("[settleTransaction] Gagal mengirim email kredensial member:", emailErr);
    }
  }

  return {
    settled: true,
    rewardRecorded: !!referrerMember,
    rewardAmount: cleanRewardAmount,
    referrerName: referrerMember?.stage_name || referrerMember?.full_name || null,
  };
}

/**
 * Verifies Mayar transaction payload strictly against TR-21, claims payment_deliveries,
 * and invokes settleTransaction.
 */
export async function settleFromMayar({
  mayarTx,
  localTx,
  source,
  supabaseAdmin = createServiceRoleClient(),
}: {
  mayarTx: MayarTransactionDetail;
  localTx: { id: string; order_id: string; final_amount: number };
  source: SettlementSource;
  supabaseAdmin?: ReturnType<typeof createServiceRoleClient>;
}): Promise<SettleTransactionResult> {
  // TR-21 check 1: status must be strictly "paid"
  if (String(mayarTx.status || "").toLowerCase() !== "paid") {
    return { settled: false, error: "Transaksi Mayar belum berstatus paid." };
  }

  // TR-21 check 2: extraData.orderId must match our order_id (or tx.id)
  const remoteOrderId =
    mayarTx.extraData && typeof mayarTx.extraData.orderId === "string"
      ? mayarTx.extraData.orderId
      : null;

  if (remoteOrderId !== localTx.order_id && remoteOrderId !== localTx.id) {
    console.warn("[settleFromMayar] extraData.orderId tidak cocok untuk tx:", localTx.id);
    return { settled: false, error: "Order ID pada transaksi Mayar tidak cocok." };
  }

  // TR-21 check 3: amount must match final_amount
  if (Math.round(Number(mayarTx.amount)) !== Math.round(Number(localTx.final_amount))) {
    console.warn("[settleFromMayar] Nominal tidak cocok untuk tx:", localTx.id);
    return { settled: false, error: "Nominal transaksi Mayar tidak sesuai." };
  }

  // Claim delivery atomically via RPC
  const { data: claimState, error: claimErr } = await supabaseAdmin.rpc(
    "claim_payment_delivery",
    {
      p_transaction_id: mayarTx.id,
      p_order_id: localTx.id,
      p_source: source,
    },
  );

  if (claimErr) {
    console.error("[settleFromMayar] Gagal claim_payment_delivery:", claimErr.message);
    return { settled: false, error: "Gagal mengklaim delivery pembayaran." };
  }

  if (claimState === "completed") {
    return { settled: false, alreadyPaid: true };
  }

  if (claimState === "processing") {
    return { settled: false };
  }

  try {
    const result = await settleTransaction({
      txId: localTx.id,
      source,
      supabaseAdmin,
    });

    if (result.settled || result.alreadyPaid) {
      await supabaseAdmin
        .from("payment_deliveries")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
          locked_until: null,
          last_error: null,
        })
        .eq("transaction_id", mayarTx.id);
    } else {
      await supabaseAdmin
        .from("payment_deliveries")
        .update({
          status: "failed",
          locked_until: null,
          last_error: result.error || "Settlement gagal tanpa pesan.",
        })
        .eq("transaction_id", mayarTx.id);
    }

    return result;
  } catch (err: unknown) {
    const errMsg =
      err instanceof Error ? err.message : "Unexpected settlement error";
    await supabaseAdmin
      .from("payment_deliveries")
      .update({
        status: "failed",
        locked_until: null,
        last_error: errMsg.slice(0, 500),
      })
      .eq("transaction_id", mayarTx.id);

    console.error("[settleFromMayar] Exception saat settlement:", errMsg);
    return { settled: false, error: errMsg };
  }
}

/**
 * Claims `last_checked_at` (TR-24), reads `GET /transactions/{id}` from Mayar,
 * settles if `paid`, or marks `expired` if expired.
 */
export async function checkAndSettleMayarOrder({
  orderIdOrTxId,
  source,
  minGapSeconds = 15,
}: {
  orderIdOrTxId: string;
  source: SettlementSource;
  minGapSeconds?: number;
}): Promise<CheckAndSettleResult> {
  const supabaseAdmin = createServiceRoleClient();

  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      orderIdOrTxId,
    );

  const query = supabaseAdmin
    .from("transactions")
    .select(
      "id, order_id, status, final_amount, mayar_transaction_id, expired_at, last_checked_at",
    );

  const { data: tx, error: fetchErr } = isUuid
    ? await query.eq("id", orderIdOrTxId).maybeSingle()
    : await query.eq("order_id", orderIdOrTxId).maybeSingle();

  if (fetchErr || !tx) {
    return { status: "not_found", checkedProvider: false };
  }

  if (tx.status === "paid") {
    return { status: "paid", checkedProvider: false };
  }

  if (tx.status === "expired") {
    return { status: "expired", checkedProvider: false };
  }

  if (!tx.mayar_transaction_id) {
    // Free payment (Rp 0 / voucher 100%) tidak membutuhkan invoice Mayar dan langsung dilunasi otomatis
    if (Number(tx.final_amount) === 0) {
      const settleRes = await settleTransaction({
        txId: tx.id,
        source: "free_checkout",
        supabaseAdmin,
      });
      if (settleRes.settled || settleRes.alreadyPaid) {
        return { status: "paid", checkedProvider: false, settled: settleRes.settled };
      }
      return {
        status: "pending",
        checkedProvider: false,
        error: settleRes.error,
      };
    }

    // Check lazy expiry even if invoice was never created
    if (tx.expired_at && new Date(tx.expired_at).getTime() <= Date.now()) {
      await supabaseAdmin
        .from("transactions")
        .update({ status: "expired" })
        .eq("id", tx.id)
        .eq("status", "pending");
      return { status: "expired", checkedProvider: false };
    }
    return { status: "pending", checkedProvider: false };
  }

  // TR-24: Compare-and-swap claim on last_checked_at before calling Mayar
  const now = new Date();
  const cutoffIso = new Date(now.getTime() - minGapSeconds * 1000).toISOString();

  const { data: claimedRows } = await supabaseAdmin
    .from("transactions")
    .update({ last_checked_at: now.toISOString() })
    .eq("id", tx.id)
    .eq("status", "pending")
    .or(`last_checked_at.is.null,last_checked_at.lt.${cutoffIso}`)
    .select("id");

  if (!claimedRows || claimedRows.length === 0) {
    // Another caller recently checked Mayar — return current DB state without hitting rate limit
    return { status: "pending", checkedProvider: false };
  }

  try {
    const mayarTx = await getTransaction(tx.mayar_transaction_id);
    const remoteStatus = String(mayarTx.status || "").toLowerCase();

    if (remoteStatus === "paid") {
      const settleRes = await settleFromMayar({
        mayarTx,
        localTx: {
          id: tx.id,
          order_id: tx.order_id,
          final_amount: Number(tx.final_amount),
        },
        source,
        supabaseAdmin,
      });

      if (settleRes.settled || settleRes.alreadyPaid) {
        return { status: "paid", checkedProvider: true, settled: settleRes.settled };
      }

      return {
        status: "pending",
        checkedProvider: true,
        error: settleRes.error,
      };
    }

    const isLocalExpired =
      tx.expired_at && new Date(tx.expired_at).getTime() <= Date.now();

    if (remoteStatus === "expired" || isLocalExpired) {
      await supabaseAdmin
        .from("transactions")
        .update({ status: "expired" })
        .eq("id", tx.id)
        .eq("status", "pending");
      return { status: "expired", checkedProvider: true };
    }

    return { status: "pending", checkedProvider: true };
  } catch (err) {
    if (err instanceof MayarError && err.statusCode === 429) {
      console.warn("[checkAndSettleMayarOrder] Rate limit 429 dari Mayar.");
      return {
        status: "pending",
        checkedProvider: true,
        rateLimited: true,
        error: "Batas request Mayar tercapai, silakan coba beberapa saat lagi.",
      };
    }

    console.error("[checkAndSettleMayarOrder] Gagal membaca transaksi Mayar:", err);
    return {
      status: "pending",
      checkedProvider: true,
      error: "Gagal memeriksa status pembayaran ke Mayar.",
    };
  }
}
