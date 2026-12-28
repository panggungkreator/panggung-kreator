"use server";

import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import Groq from "groq-sdk";
import nodemailer from "nodemailer";
import { resolveMembershipGroupInvite } from "@/lib/payments/membership-whatsapp";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import {
  confirmPaymentWithRewardAction,
  sendReferralRewardNotificationEmail,
} from "./referral-actions";
import {
  getPaymentFeeSettingsAction,
  getReferralCommissionSettingsAction,
} from "./settings-actions";
import type { ItemFeeOverride } from "@/lib/payments/fee-config";
import { createQrisInvoice } from "@/lib/mayar/invoice";
import { MayarError } from "@/lib/mayar/client";
import { parsePaymentDetail } from "@/lib/mayar/payment-detail";
import {
  computeCheckoutPricing,
  parsePackagePrice,
  type PricingBreakdown,
} from "@/lib/payments/pricing";
import { checkAndSettleMayarOrder, settleTransaction } from "@/lib/payments/settle";
import { checkPermission } from "@/lib/check-permission";

function getActivePaymentProvider(): "mayar" | "manual" {
  const configured = process.env.PAYMENT_PROVIDER?.trim().toLowerCase();
  if (configured === "manual") return "manual";
  if (configured === "mayar") return "mayar";
  return process.env.MAYAR_API_KEY?.trim() ? "mayar" : "manual";
}

function isValidOrderId(orderId: unknown): orderId is string {
  return (
    typeof orderId === "string" &&
    orderId.trim().length >= 4 &&
    orderId.trim().length <= 120
  );
}

/**
 * Menghitung rincian harga checkout 100% di backend (packages.price + voucher + fee QRIS 0,7%)
 * agar tidak dapat dimanipulasi melalui Inspect Element di browser.
 */
export async function getCheckoutPricingAction(
  packageId?: string,
  voucherCode?: string,
): Promise<{
  success: boolean;
  data?: PricingBreakdown & {
    provider: "mayar" | "manual";
    packageName: string;
    voucherApplied: boolean;
    voucherCode: string | null;
  };
  error?: string;
}> {
  try {
    const supabaseAdmin = createServiceRoleClient();
    const provider = getActivePaymentProvider();

    let basePrice = 49000;
    let packageName = "Paket Advanced";
    let itemFeeOverride: ItemFeeOverride | null = null;

    if (packageId) {
      const { data: pkg } = await supabaseAdmin
        .from("packages")
        .select("name, price, fee_mode, fee_type, fee_value")
        .eq("id", packageId)
        .maybeSingle();

      if (pkg) {
        basePrice = parsePackagePrice(pkg.price, 49000);
        if (pkg.name) packageName = pkg.name;
        itemFeeOverride = {
          fee_mode: pkg.fee_mode,
          fee_type: pkg.fee_type,
          fee_value: pkg.fee_value,
        };
      }
    }

    let discountType: string | null = null;
    let discountValue: number | null = null;
    let cleanVoucherCode: string | null = null;

    if (voucherCode && voucherCode.trim()) {
      const code = voucherCode.trim().toUpperCase();
      const { data: voucher } = await supabaseAdmin
        .from("vouchers")
        .select("*")
        .eq("code", code)
        .maybeSingle();

      if (!voucher) {
        return {
          success: false,
          error: "Kode voucher tidak valid atau tidak ditemukan.",
        };
      }
      if (!voucher.is_active) {
        return { success: false, error: "Kode voucher sudah tidak aktif." };
      }
      if (voucher.max_uses > 0 && voucher.current_uses >= voucher.max_uses) {
        return {
          success: false,
          error: "Batas penggunaan kode voucher ini sudah habis.",
        };
      }
      if (voucher.expires_at && new Date(voucher.expires_at) < new Date()) {
        return { success: false, error: "Kode voucher sudah kadaluarsa." };
      }

      discountType = voucher.discount_type;
      discountValue = Number(voucher.discount_value) || 0;
      cleanVoucherCode = voucher.code;
    }

    const feeSettings = await getPaymentFeeSettingsAction();
    const breakdown = computeCheckoutPricing({
      basePrice,
      discountType,
      discountValue,
      includeQrisFee: provider === "mayar",
      feeSettings,
      itemFeeOverride,
    });

    return {
      success: true,
      data: {
        ...breakdown,
        provider,
        packageName,
        voucherApplied: !!cleanVoucherCode,
        voucherCode: cleanVoucherCode,
      },
    };
  } catch (err) {
    console.error("[getCheckoutPricingAction] Error:", err);
    return {
      success: false,
      error: "Gagal menghitung rincian pembayaran dari server.",
    };
  }
}

type OnboardingPayload = {
  full_name: string;
  stage_name: string;
  birth_place: string;
  birth_date: string;
  whatsapp_number: string;
  instagram_username: string;
  occupation: string;
};

export async function submitOnboardingData(payload: OnboardingPayload) {
  try {
    const cookieStore = await cookies();

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
          set(name: string, value: string, options: CookieOptions) {
            cookieStore.set({ name, value, ...options });
          },
          remove(name: string, options: CookieOptions) {
            cookieStore.set({ name, value: "", ...options });
          },
        },
      }
    );

    // Get current user session
    const { data: { session }, error: authError } = await supabase.auth.getSession();

    if (authError || !session?.user) {
      return { success: false, error: "Sesi tidak ditemukan atau kadaluarsa. Silakan login kembali." };
    }

    const userId = session.user.id;
    const userEmail = session.user.email;

    // Check if user already exists in members table
    const { data: existingMember } = await supabase
      .from("members")
      .select("id")
      .eq("id", userId)
      .single();

    let dbError;
    let generatedDescription = "";

    try {
      const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
      const prompt = `Buatkan deskripsi singkat dan elegan (maksimal 3 kalimat) dalam bahasa Indonesia tentang seorang kreator dengan nama panggung "${payload.stage_name}". Dia lahir di ${payload.birth_place} pada tanggal ${payload.birth_date}. Pekerjaannya saat ini adalah ${payload.occupation}. Buat deskripsinya profesional, kreatif, dan cocok untuk profil portfolio. Jangan menggunakan kata sapaan atau penjelasan tambahan, langsung berikan deskripsinya.`;

      const chatCompletion = await groq.chat.completions.create({
        messages: [{ role: "user", content: prompt }],
        model: "llama3-8b-8192",
        temperature: 0.7,
        max_tokens: 150,
      });

      generatedDescription = chatCompletion.choices[0]?.message?.content?.trim() || "";
    } catch (groqError) {
      console.error("Groq generation failed:", groqError);
      generatedDescription = `${payload.occupation} yang berbakat dari ${payload.birth_place}. Dikenal dengan nama panggung ${payload.stage_name}.`;
    }

    if (existingMember) {
      // Update existing record
      const { error } = await supabase
        .from("members")
        .update({
          full_name: payload.full_name,
          stage_name: payload.stage_name,
          birth_place: payload.birth_place,
          birth_date: payload.birth_date,
          whatsapp_number: payload.whatsapp_number,
          instagram_username: payload.instagram_username,
          occupation: payload.occupation,
          description: generatedDescription,
          email: userEmail,
          updated_at: new Date().toISOString()
        })
        .eq("id", userId);
      dbError = error;
    } else {
      // Insert new record
      const { error } = await supabase
        .from("members")
        .insert({
          id: userId,
          full_name: payload.full_name,
          stage_name: payload.stage_name,
          birth_place: payload.birth_place,
          birth_date: payload.birth_date,
          whatsapp_number: payload.whatsapp_number,
          instagram_username: payload.instagram_username,
          occupation: payload.occupation,
          description: generatedDescription,
          email: userEmail,
        });
      dbError = error;
    }

    if (dbError) {
      console.error("Database error:", dbError);
      return { success: false, error: dbError.message };
    }

    return { success: true };

  } catch (error) {
    console.error("Onboarding submission error:", error);
    return { success: false, error: "Terjadi kesalahan internal server." };
  }
}

function cleanSocialUsername(val?: string | null): string | null {
  if (!val) return null;
  let cleaned = val.trim();
  if (!cleaned || cleaned === "-") return null;
  cleaned = cleaned.replace(/^https?:\/\/(www\.)?(instagram\.com|tiktok\.com\/@?)/i, "");
  cleaned = cleaned.split("?")[0].replace(/\/+$/, "");
  cleaned = cleaned.replace(/^@+/, "").trim();
  return cleaned || null;
}

type CheckoutPayload = {
  fullName: string;
  stageName: string;
  instagram: string;
  tiktok: string;
  whatsapp: string;
  email: string;
  profession: string;
  packageId?: string;
  usedVoucherCode?: string;
  finalPrice?: number;
  referralCode?: string;
  useReferralBalance?: number;
};

export async function validateVoucherAction(code: string) {
  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) { return ""; },
          set() { },
          remove() { },
        },
      }
    );

    const { data: voucher, error } = await supabase
      .from("vouchers")
      .select("*")
      .eq("code", code)
      .single();

    if (error || !voucher) {
      return { success: false, error: "Kode voucher tidak valid atau tidak ditemukan." };
    }

    if (!voucher.is_active) {
      return { success: false, error: "Kode voucher sudah tidak aktif." };
    }

    if (voucher.max_uses > 0 && voucher.current_uses >= voucher.max_uses) {
      return { success: false, error: "Batas penggunaan kode voucher ini sudah habis." };
    }

    if (voucher.expires_at && new Date(voucher.expires_at) < new Date()) {
      return { success: false, error: "Kode voucher sudah kadaluarsa." };
    }

    return {
      success: true,
      discount_type: voucher.discount_type,
      discount_value: voucher.discount_value
    };
  } catch (error: any) {
    return { success: false, error: "Terjadi kesalahan sistem saat memvalidasi voucher." };
  }
}

const REGISTRATION_EXPIRY_MS = 60 * 60 * 1000; // 60 menit

function isTxPastExpiry(
  tx: { status?: string | null; expired_at?: string | null; created_at?: string | null },
  nowMs = Date.now(),
): boolean {
  if (tx.status === "expired") return true;
  if (tx.expired_at) {
    const expMs = new Date(tx.expired_at).getTime();
    if (!Number.isNaN(expMs) && expMs <= nowMs) return true;
  }
  if (tx.created_at) {
    const createdMs = new Date(tx.created_at).getTime();
    if (!Number.isNaN(createdMs) && createdMs + REGISTRATION_EXPIRY_MS <= nowMs) {
      return true;
    }
  }
  return false;
}

/**
 * Membersihkan akun member + transaksi yang belum dibayar dan sudah melewati batas 60 menit.
 * Menolak keras menyentuh admin, member yang sudah paid, atau transaksi yang sudah paid.
 */
async function cleanupExpiredUnpaidMemberById(
  supabaseAdmin: ReturnType<typeof createServiceRoleClient>,
  memberId: string,
): Promise<boolean> {
  const [{ data: memberRow }, { data: memberTxs }] = await Promise.all([
    supabaseAdmin
      .from("members")
      .select("id, role, payment_status")
      .eq("id", memberId)
      .maybeSingle(),
    supabaseAdmin
      .from("transactions")
      .select("id, status, expired_at, created_at")
      .eq("member_id", memberId),
  ]);

  if (!memberRow) return false;
  if (memberRow.role === "admin" || memberRow.payment_status === "paid") {
    return false;
  }

  const txs = memberTxs || [];
  if (txs.some((t) => t.status === "paid")) {
    return false;
  }

  // Jika masih ada transaksi pending yang belum expired, jangan hapus
  if (txs.length > 0 && txs.some((t) => !isTxPastExpiry(t))) {
    return false;
  }

  // Semua transaksi sudah expired (atau tidak ada transaksi tersisa) -> bersihkan total
  if (txs.length > 0) {
    await supabaseAdmin
      .from("transactions")
      .delete()
      .eq("member_id", memberId)
      .neq("status", "paid");
  }

  await supabaseAdmin.from("members").delete().eq("id", memberId);
  await supabaseAdmin.auth.admin.deleteUser(memberId);
  revalidatePath("/admin/payment");
  revalidatePath("/admin/members");
  return true;
}

async function cleanupExpiredUnpaidOrder(
  supabaseAdmin: ReturnType<typeof createServiceRoleClient>,
  orderId: string,
): Promise<boolean> {
  const { data: tx } = await supabaseAdmin
    .from("transactions")
    .select("id, status, member_id, expired_at, created_at")
    .eq("order_id", orderId.trim())
    .maybeSingle();

  if (!tx || tx.status === "paid") return false;
  if (!isTxPastExpiry(tx)) return false;

  await supabaseAdmin
    .from("transactions")
    .delete()
    .eq("id", tx.id)
    .neq("status", "paid");

  if (tx.member_id) {
    await cleanupExpiredUnpaidMemberById(supabaseAdmin, tx.member_id);
  } else {
    revalidatePath("/admin/payment");
  }

  return true;
}

export async function registerMemberAction(payload: CheckoutPayload) {
  try {
    const supabase = await createClient();

    // 1. Generate Username & Password
    const baseName = (payload.stageName || payload.fullName || "member")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const generatedUsername = `${baseName}${randomSuffix}`;
    const generatedPassword = `Panggung${Math.floor(1000 + Math.random() * 9000)}!`;

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const key =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY ||
      "";

    // Validasi environment variables sebelum memanggil Admin API
    if (!url || !key) {
      console.error("[registerMemberAction] Missing Supabase server env vars.");
      return { success: false, error: "Konfigurasi server tidak lengkap. Hubungi Admin." };
    }

    // Initialize Supabase Admin client using official service-role client
    const supabaseAdmin = createServiceRoleClient();

    const cleanEmail = payload.email.trim().toLowerCase();
    const cleanWhatsapp = payload.whatsapp ? payload.whatsapp.trim() : "";

    // 1.5 Pre-submission validation: Check existing email or WhatsApp before calling createUser
    // Jika akun lama belum bayar dan sudah melewati batas waktu 60 menit, bersihkan otomatis agar bisa daftar ulang.
    if (cleanEmail) {
      const { data: existingEmailMember } = await supabaseAdmin
        .from("members")
        .select("id")
        .eq("email", cleanEmail)
        .maybeSingle();

      if (existingEmailMember) {
        const cleaned = await cleanupExpiredUnpaidMemberById(supabaseAdmin, existingEmailMember.id);
        if (!cleaned) {
          return {
            success: false,
            error: "Email ini sudah terdaftar. Silakan gunakan email lain atau hubungi Admin.",
          };
        }
      }
    }

    if (cleanWhatsapp) {
      const { data: existingWaMember } = await supabaseAdmin
        .from("members")
        .select("id")
        .eq("whatsapp_number", cleanWhatsapp)
        .maybeSingle();

      if (existingWaMember) {
        const cleaned = await cleanupExpiredUnpaidMemberById(supabaseAdmin, existingWaMember.id);
        if (!cleaned) {
          return {
            success: false,
            error: "Nomor WhatsApp ini sudah terdaftar oleh akun lain. Gunakan nomor WhatsApp yang berbeda.",
          };
        }
      }
    }

    // 2. Sign Up User using Supabase Auth Admin API (bypasses rate limit and email verification SMTP)
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: payload.email.trim(),
      password: generatedPassword,
      email_confirm: true, // auto-confirm the email
      user_metadata: {
        full_name: payload.fullName,
        stage_name: payload.stageName || payload.fullName,
        whatsapp_number: payload.whatsapp,
        username: generatedUsername,
      },
    });

    if (authError) {
      const errorProps: Record<string, any> = {};
      Object.getOwnPropertyNames(authError).forEach((k) => {
        errorProps[k] = (authError as any)[k];
      });
      console.error("[REGISTER AUTH ERROR DETAILS]:", JSON.stringify(errorProps));

      let friendlyError = authError.message;
      const lowerMsg = (authError.message || "").toLowerCase();

      if (lowerMsg.includes("rate limit")) {
        friendlyError = "Batas pendaftaran email terlampaui (rate limit Supabase). Silakan coba lagi nanti atau hubungi Admin.";
      } else if (lowerMsg.includes("already registered") || lowerMsg.includes("already exists")) {
        friendlyError = "Email sudah terdaftar. Jika sebelumnya Anda belum menyelesaikan pembayaran dan sesi telah habis, silakan hubungi Admin untuk bantuan.";
      } else if (authError.name === "AuthRetryableFetchError" || !friendlyError || friendlyError === "{}") {
        friendlyError = `Gagal terhubung ke Supabase Auth (Status ${authError.status || 500}). Periksa koneksi jaringan atau URL Supabase server.`;
      } else if (authError.status === 500) {
        friendlyError = `Supabase Auth Error (Status 500): ${authError.message}. Periksa konfigurasi API Key / DB Trigger di Supabase.`;
      }
      return { success: false, error: friendlyError };
    }

    const user = authData?.user;
    if (!user) {
      return { success: false, error: "Gagal membuat akun autentikasi." };
    }

    // Determine Base Price & Package Name from DB (never trust client price)
    const paymentProvider = getActivePaymentProvider();
    let validBasePrice = 49000;
    let packageName = "Panggung Kreator Membership";
    let packageFeeOverride: ItemFeeOverride | null = null;
    if (payload.packageId) {
      const { data: pkg } = await supabaseAdmin
        .from("packages")
        .select("name, price, fee_mode, fee_type, fee_value")
        .eq("id", payload.packageId)
        .single();

      if (pkg) {
        validBasePrice = parsePackagePrice(pkg.price, 49000);
        if (pkg.name) packageName = pkg.name;
        packageFeeOverride = {
          fee_mode: pkg.fee_mode,
          fee_type: pkg.fee_type,
          fee_value: pkg.fee_value,
        };
      }
    }

    // Server-side recalculate pricing (voucher + 0.7% QRIS fee for Mayar)
    let voucherDiscountType: string | null = null;
    let voucherDiscountValue: number | null = null;
    let voucherId: string | null = null;

    if (payload.usedVoucherCode) {
      const cleanVoucherCode = payload.usedVoucherCode.trim().toUpperCase();
      const { data: voucher } = await supabaseAdmin
        .from("vouchers")
        .select("*")
        .eq("code", cleanVoucherCode)
        .single();

      if (
        voucher &&
        voucher.is_active &&
        (voucher.max_uses === 0 || voucher.current_uses < voucher.max_uses) &&
        (!voucher.expires_at || new Date(voucher.expires_at) >= new Date())
      ) {
        voucherId = voucher.id;
        voucherDiscountType = voucher.discount_type;
        voucherDiscountValue = Number(voucher.discount_value) || 0;

        await supabaseAdmin
          .from("vouchers")
          .update({ current_uses: voucher.current_uses + 1 })
          .eq("id", voucher.id);
      } else {
        return {
          success: false,
          error: "Voucher yang Anda gunakan sudah tidak berlaku atau kuota habis.",
        };
      }
    }

    const feeSettings = await getPaymentFeeSettingsAction();
    const pricing = computeCheckoutPricing({
      basePrice: validBasePrice,
      discountType: voucherDiscountType,
      discountValue: voucherDiscountValue,
      includeQrisFee: paymentProvider === "mayar",
      feeSettings,
      itemFeeOverride: packageFeeOverride,
    });

    // Handle Referral Code Validation & Attribution
    let referralOwnerId: string | null = null;
    let cleanReferralCode: string | null = null;

    if (payload.referralCode && payload.referralCode.trim()) {
      cleanReferralCode = payload.referralCode.trim().toUpperCase();

      const { data: refCode } = await supabaseAdmin
        .from("referral_codes")
        .select("id, owner_member_id, is_active, max_usage, usage_count")
        .eq("code", cleanReferralCode)
        .maybeSingle();

      if (refCode && refCode.is_active) {
        if (refCode.max_usage === 0 || refCode.usage_count < refCode.max_usage) {
          referralOwnerId = refCode.owner_member_id;

          await supabaseAdmin.rpc("use_referral_code", {
            p_code: cleanReferralCode,
            p_member_id: user.id,
          });
        }
      } else {
        const { data: refMember } = await supabaseAdmin
          .from("members")
          .select("id")
          .or(`affiliate_code.eq.${cleanReferralCode},my_referral_code.eq.${cleanReferralCode}`)
          .maybeSingle();

        if (refMember) {
          referralOwnerId = refMember.id;
        }
      }
    }

    // 3. Unique code only applies in legacy manual mode; Mayar uses exact amount + 0.7% QRIS fee
    const uniqueCode =
      paymentProvider === "manual" && pricing.subtotal > 0
        ? Math.floor(100 + Math.random() * 900)
        : 0;
    const finalPayableAmount =
      paymentProvider === "mayar"
        ? pricing.finalAmount
        : pricing.subtotal > 0
          ? pricing.subtotal + uniqueCode
          : 0;

    // Generate order ID
    const orderId = `PK-AKAD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const cleanIg = cleanSocialUsername(payload.instagram);
    const cleanTt = cleanSocialUsername(payload.tiktok);

    // 4. Save/Update Member Details in Database
    const { error: dbError } = await supabaseAdmin
      .from("members")
      .upsert({
        id: user.id,
        full_name: payload.fullName.trim(),
        stage_name: (payload.stageName || payload.fullName).trim(),
        whatsapp_number: payload.whatsapp.trim(),
        email: payload.email.trim(),
        social_media: {
          instagram: cleanIg,
          tiktok: cleanTt,
        },
        occupation: payload.profession?.trim() || "Lainnya",
        username: generatedUsername,
        temporary_password: generatedPassword,
        payment_status: "pending",
        membership_tier: "new_member",
        role: "member",
        used_voucher_code: payload.usedVoucherCode || null,
        package_id: payload.packageId || null,
        final_price: finalPayableAmount,
        payment_order_id: orderId,
        referred_by: referralOwnerId || null,
        referred_by_member_id: referralOwnerId || null,
      });

    if (dbError) {
      console.error("[registerMemberAction] Database insert error:", dbError);

      try {
        await supabaseAdmin.auth.admin.deleteUser(user.id);
      } catch (rollbackErr) {
        console.error("[registerMemberAction] Rollback auth error:", rollbackErr);
      }

      const dbErrMsg = dbError.message || "";
      if (dbErrMsg.includes("members_whatsapp_number_key") || (dbErrMsg.includes("duplicate key") && dbErrMsg.includes("whatsapp"))) {
        return { success: false, error: "Nomor WhatsApp ini sudah terdaftar oleh akun lain. Gunakan nomor WhatsApp yang berbeda atau hubungi Admin jika ini adalah kesalahan." };
      }
      if (dbErrMsg.includes("members_email_key") || (dbErrMsg.includes("duplicate key") && dbErrMsg.includes("email"))) {
        return { success: false, error: "Email ini sudah terdaftar. Silakan gunakan email lain atau hubungi Admin." };
      }
      if (dbErrMsg.includes("members_username_key") || (dbErrMsg.includes("duplicate key") && dbErrMsg.includes("username"))) {
        return { success: false, error: "Username yang dibuat secara otomatis sudah ada. Silakan coba daftar kembali." };
      }

      return { success: false, error: dbError.message };
    }

    // 5. Save Transaction BEFORE calling Mayar (TR-23)
    const txPaymentMethod =
      finalPayableAmount === 0
        ? "Gratis (Voucher 100%)"
        : paymentProvider === "mayar"
          ? "QRIS (Mayar)"
          : "Transfer Bank";

    const initialExpiredAt = new Date(Date.now() + REGISTRATION_EXPIRY_MS).toISOString();

    const { data: insertedTx, error: txError } = await supabaseAdmin
      .from("transactions")
      .insert({
        member_id: user.id,
        package_id: payload.packageId || null,
        voucher_id: voucherId,
        referral_code: cleanReferralCode || null,
        referred_by_id: referralOwnerId || null,
        affiliate_code_used: cleanReferralCode || null,
        order_id: orderId,
        status: "pending",
        gross_amount: pricing.basePrice,
        discount_amount: pricing.discountAmount,
        payment_fee: pricing.paymentFee,
        final_amount: finalPayableAmount,
        unique_code: uniqueCode,
        payment_method: txPaymentMethod,
        expired_at: initialExpiredAt,
      })
      .select("id")
      .single();

    if (txError) {
      console.error("[registerMemberAction] Transaction insert error:", txError);
      try {
        await supabaseAdmin.auth.admin.deleteUser(user.id);
      } catch (rollbackErr) {
        console.error("[registerMemberAction] Rollback auth error after tx:", rollbackErr);
      }
      return { success: false, error: txError.message };
    }

    // 6. Free Payment (Rp 0 / Voucher 100%) langsung dilunasi otomatis; selain itu buat invoice Mayar QRIS
    let invoiceData:
      | {
          qrString: string | null;
          link: string;
          expiredAt: string;
          amount: number;
          paymentFee: number;
        }
      | undefined;
    let invoiceError: string | undefined;

    if (finalPayableAmount === 0 && insertedTx?.id) {
      const settleRes = await settleTransaction({
        txId: insertedTx.id,
        source: "free_checkout",
        supabaseAdmin,
      });
      if (!settleRes.settled && !settleRes.alreadyPaid) {
        console.error("[registerMemberAction] Gagal settle free payment:", settleRes.error);
      } else {
        revalidatePath("/admin/payment");
        revalidatePath("/admin/members");
      }
    } else if (paymentProvider === "mayar" && finalPayableAmount > 0) {
      const invRes = await createMayarInvoiceAction(orderId);
      if (invRes.success && invRes.data) {
        invoiceData = invRes.data;
      } else {
        invoiceError = invRes.error || "Gagal membuat QRIS pembayaran. Silakan klik Coba Lagi.";
      }
    }

    // 7. Email kredensial & konfirmasi hanya dikirim setelah pembayaran berhasil (paid) oleh settlement engine.

    return {
      success: true,
      userId: user.id,
      orderId,
      username: generatedUsername,
      basePrice: pricing.basePrice,
      discountAmount: pricing.discountAmount,
      subtotal: pricing.subtotal,
      paymentFee: pricing.paymentFee,
      finalPrice: finalPayableAmount,
      uniqueCode,
      paymentProvider,
      expiredAt: invoiceData?.expiredAt ?? initialExpiredAt,
      invoice: invoiceData,
      invoiceError,
      whatsappGroupUrl: finalPayableAmount === 0 ? await resolveMembershipGroupInvite() : null,
    };

  } catch (error: any) {
    console.error("Registration action error:", error);
    return { success: false, error: error.message || "Terjadi kesalahan internal server." };
  }
}

export async function verifyMemberPaymentAction(memberId: string) {
  try {
    const supabase = await createClient();

    // Cek apakah user yang memanggil adalah admin
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return { success: false, error: "Tidak diotorisasi" };
    }

    const { data: adminMember } = await supabase
      .from("members")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!adminMember || adminMember.role !== "admin") {
      return { success: false, error: "Hanya admin yang diperbolehkan memverifikasi pembayaran." };
    }

    const supabaseAdmin = createServiceRoleClient();

    // Cek apakah ada transaksi pending untuk member ini di tabel transactions
    const { data: tx } = await supabaseAdmin
      .from("transactions")
      .select("id, status")
      .eq("member_id", memberId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (tx && tx.status !== "paid") {
      // Panggil confirmPaymentWithRewardAction agar alur komisi referral, ledger & email terpicu
      const confirmRes = await confirmPaymentWithRewardAction({
        transactionId: tx.id,
      });

      if (!confirmRes.success) {
        console.warn("confirmPaymentWithRewardAction warning:", confirmRes.error);
        // Fallback update payment_status jika ada kendala
        await supabaseAdmin
          .from("members")
          .update({ payment_status: "paid" })
          .eq("id", memberId);
      }
      return { success: true };
    }

    // Fallback jika tidak ada transaksi di tabel transactions
    const { data: memberToVerify, error: fetchError } = await supabaseAdmin
      .from("members")
      .select("id, email, username, full_name, stage_name, temporary_password, final_price, referred_by, referred_by_member_id")
      .eq("id", memberId)
      .single();

    if (fetchError || !memberToVerify) {
      return { success: false, error: "Gagal mengambil data member." };
    }

    // Update status
    const { error } = await supabaseAdmin
      .from("members")
      .update({
        payment_status: "paid",
        membership_tier: "membership",
        tier_changed_at: new Date().toISOString(),
        tier_changed_by: user.id,
      })
      .eq("id", memberId);

    if (error) {
      return { success: false, error: error.message };
    }

    // Jika member ini punya referrer, proses komisi referral & email
    const referrerId = memberToVerify.referred_by || memberToVerify.referred_by_member_id;
    if (referrerId) {
      const { data: refUser } = await supabaseAdmin
        .from("members")
        .select("id, full_name, stage_name, email, commission_balance")
        .eq("id", referrerId)
        .single();

      if (refUser) {
        const settings = await getReferralCommissionSettingsAction();
        let rewardAmount = 10000;
        if (settings.mode === "percentage") {
          const pct = parseFloat(settings.percentage) || 30;
          // Ambil harga produk murni tanpa digit nomor unik
          const finalPrice = Number(memberToVerify.final_price || 49000);
          const uniqueCode = finalPrice > 1000 ? finalPrice % 1000 : 0;
          const pureProductPrice = Math.max(0, finalPrice - uniqueCode) || 49000;
          rewardAmount = Math.round((pureProductPrice * pct) / 100);
        } else {
          rewardAmount = parseInt(settings.flatAmount.replace(/\D/g, ""), 10) || 10000;
        }
        const newBalance = Number(refUser.commission_balance || 0) + rewardAmount;

        await supabaseAdmin
          .from("members")
          .update({ commission_balance: newBalance })
          .eq("id", refUser.id);

        await supabaseAdmin
          .from("commission_ledger")
          .insert({
            member_id: refUser.id,
            type: "pending",
            amount: rewardAmount,
            balance_after: newBalance,
            source: "referral_reward",
            description: `Komisi referral dari pendaftaran ${memberToVerify.full_name || "member"}`,
            created_by: user.id,
          });

        if (refUser.email) {
          sendReferralRewardNotificationEmail({
            recipientEmail: refUser.email,
            recipientName: refUser.stage_name || refUser.full_name || "Kreator",
            referralCode: "KODE REFERRAL",
            newMemberName: memberToVerify.full_name || "Member Baru",
            packageName: "Akademi Membership",
            finalAmount: 49000,
            rewardAmount: rewardAmount,
            newBalance: newBalance,
          }).catch((err) => console.error("Error email reward notification:", err));
        }
      }
    }

    // Kirim Email Konfirmasi menggunakan Nodemailer ke pembeli
    if (process.env.SMTP_USER && process.env.SMTP_PASS && memberToVerify.email) {
      try {
        let finalPassword = memberToVerify.temporary_password;

        if (!finalPassword) {
          finalPassword = `Panggung${Math.floor(1000 + Math.random() * 9000)}!`;
          try {
            await supabaseAdmin.auth.admin.updateUserById(memberToVerify.id, {
              password: finalPassword,
            });
            await supabaseAdmin
              .from("members")
              .update({ temporary_password: finalPassword })
              .eq("id", memberToVerify.id);
          } catch (passErr) {
            console.warn("Gagal update password member:", passErr);
          }
        }

        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST || "smtp.gmail.com",
          port: parseInt(process.env.SMTP_PORT || "465"),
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
        const memberName = memberToVerify.stage_name || memberToVerify.full_name || "Kreator";
        const memberUsername = memberToVerify.username || memberToVerify.email;

        const memberGroupInviteUrl = await resolveMembershipGroupInvite();
    await transporter.sendMail({
          from: `"Panggung Kreator" <${process.env.SMTP_USER}>`,
          to: memberToVerify.email,
          subject: "Pembayaran Terkonfirmasi & Kredensial Akun - Panggung Kreator",
          html: `
            <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; background-color: #f8fafc; padding: 20px;">
              <div style="background-color: #18181b; color: #ffffff; padding: 28px 24px; text-align: center; border-radius: 12px 12px 0 0;">
                <h1 style="margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; text-transform: uppercase;">
                  Panggung Kreator
                </h1>
                <p style="margin: 6px 0 0 0; font-size: 13px; color: #a1a1aa;">
                  Pembayaran Terkonfirmasi & Akses Akun Akademi
                </p>
              </div>

              <div style="background-color: #ffffff; padding: 28px 24px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 12px 12px;">
                <h2 style="color: #bc151b; margin-top: 0; font-size: 18px;">Selamat, Pembayaran Anda Sudah Terkonfirmasi! 🎉</h2>
                <p style="font-size: 15px; color: #334155; margin-top: 0;">
                  Halo <strong>${memberName}</strong>,
                </p>
                <p style="font-size: 14px; color: #475569; line-height: 1.6;">
                  Pembayaran Anda untuk bergabung di <strong>Panggung Kreator Akademi</strong> telah berhasil kami verifikasi. Akun Anda kini telah aktif sepenuhnya. Berikut adalah informasi kredensial untuk login ke platform:
                </p>

                <!-- CREDENTIAL BOX -->
                <div style="background-color: #f1f5f9; border: 1px solid #cbd5e1; padding: 20px; border-radius: 8px; margin: 24px 0;">
                  <div style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px;">
                    🔑 KREDENSIAL LOGIN ANDA
                  </div>
                  <table style="width: 100%; border-collapse: collapse; font-family: monospace; font-size: 14px;">
                    <tr>
                      <td style="width: 100px; color: #64748b; padding: 6px 0; font-weight: 600;">Email:</td>
                      <td style="color: #0f172a; padding: 6px 0; font-weight: 700;">${memberToVerify.email}</td>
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

                <!-- LOGIN BUTTON -->
                <div style="text-align: center; margin: 24px 0;">
                  <a href="${loginUrl}" style="background-color: #0f172a; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: 700; font-size: 14px; display: inline-block;">
                    Masuk ke Akun Saya &rarr;
                  </a>
                </div>

                <!-- WHATSAPP GROUP SECTION -->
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
      } catch (emailError) {
        console.error("Gagal mengirim email konfirmasi:", emailError);
      }
    }

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Terjadi kesalahan internal." };
  }
}

export async function deleteMembersAction(memberIds: string[]) {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) { return cookieStore.get(name)?.value; },
          set(name: string, value: string, options: CookieOptions) { },
          remove(name: string, options: CookieOptions) { },
        },
      }
    );

    // Cek apakah user yang memanggil adalah admin
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      return { success: false, error: "Tidak diotorisasi" };
    }

    const { data: adminMember } = await supabase
      .from("members")
      .select("role")
      .eq("id", session.user.id)
      .single();

    if (!adminMember || adminMember.role !== "admin") {
      return { success: false, error: "Hanya admin yang diperbolehkan menghapus data." };
    }

    const supabaseAdmin = createServiceRoleClient();

    // Loop through each member id to delete auth account and member record
    // Note: If members table has ON DELETE CASCADE from auth.users, deleting auth user is enough.
    // However, we will delete auth.user which should cascade if setup correctly, 
    // or we delete both explicitly.
    for (const id of memberIds) {
      // Delete member record first (just in case cascade is not set)
      await supabaseAdmin.from("members").delete().eq("id", id);
      // Delete auth user
      await supabaseAdmin.auth.admin.deleteUser(id);
    }

    return { success: true };
  } catch (error: any) {
    console.error("Delete members error:", error);
    return { success: false, error: error.message || "Terjadi kesalahan saat menghapus data." };
  }
}

/**
 * Membuat (atau menggunakan ulang) invoice QRIS Mayar untuk order yang masih pending.
 * Tidak pernah mengembalikan data pribadi buyer (NFR-03).
 */
export async function createMayarInvoiceAction(orderId: string): Promise<{
  success: boolean;
  data?: {
    qrString: string | null;
    link: string;
    expiredAt: string;
    amount: number;
    paymentFee: number;
  };
  error?: string;
}> {
  try {
    if (!isValidOrderId(orderId)) {
      return { success: false, error: "Order ID tidak valid." };
    }

    const supabaseAdmin = createServiceRoleClient();
    const { data: tx, error: txErr } = await supabaseAdmin
      .from("transactions")
      .select(`
        id,
        order_id,
        status,
        final_amount,
        payment_fee,
        mayar_invoice_id,
        mayar_transaction_id,
        payment_link,
        payment_detail,
        expired_at,
        members:member_id (
          full_name,
          email,
          whatsapp_number
        ),
        packages:package_id (
          name
        )
      `)
      .eq("order_id", orderId.trim())
      .maybeSingle();

    if (txErr || !tx) {
      return { success: false, error: "Pesanan tidak ditemukan." };
    }

    if (tx.status === "paid") {
      return { success: false, error: "Pesanan ini sudah lunas." };
    }

    // Jika invoice sebelumnya masih berlaku, pakai ulang data tersimpan
    if (
      tx.status === "pending" &&
      tx.payment_link &&
      tx.expired_at &&
      new Date(tx.expired_at).getTime() > Date.now()
    ) {
      const parsedDetail = parsePaymentDetail(tx.payment_detail);
      return {
        success: true,
        data: {
          qrString: parsedDetail?.qrString ?? null,
          link: tx.payment_link,
          expiredAt: tx.expired_at,
          amount: Number(tx.final_amount) || 0,
          paymentFee: Number(tx.payment_fee) || 0,
        },
      };
    }

    const finalAmount = Number(tx.final_amount) || 0;
    if (finalAmount <= 0) {
      return { success: false, error: "Nominal pembayaran harus lebih dari Rp 0." };
    }

    const member = tx.members as any;
    const pkg = tx.packages as any;
    const expiryDate = new Date(Date.now() + 60 * 60 * 1000); // 60 menit (D-2)

    const invoice = await createQrisInvoice({
      orderId: tx.order_id,
      name: member?.full_name || "Member Panggung Kreator",
      email: member?.email || "",
      mobile: member?.whatsapp_number || "",
      amount: finalAmount,
      description: `Pendaftaran ${pkg?.name || "Panggung Kreator Akademi"} (${tx.order_id})`,
      itemDescription: pkg?.name || "Panggung Kreator Membership",
      expiredAt: expiryDate,
    });

    const { error: updateErr } = await supabaseAdmin
      .from("transactions")
      .update({
        status: "pending",
        mayar_invoice_id: invoice.invoiceId,
        mayar_transaction_id: invoice.transactionId,
        payment_link: invoice.link,
        payment_detail: invoice.paymentDetail,
        expired_at: invoice.expiredAt,
        payment_method: "QRIS (Mayar)",
      })
      .eq("id", tx.id);

    if (updateErr) {
      console.error("[createMayarInvoiceAction] Gagal simpan invoice ke DB:", updateErr.message);
    }

    return {
      success: true,
      data: {
        qrString: invoice.paymentDetail?.qrString ?? null,
        link: invoice.link,
        expiredAt: invoice.expiredAt,
        amount: finalAmount,
        paymentFee: Number(tx.payment_fee) || 0,
      },
    };
  } catch (err) {
    if (err instanceof MayarError) {
      if (err.statusCode === 429 && err.isDuplicateCreate) {
        return {
          success: false,
          error: "Tunggu 1 menit lalu coba lagi.",
        };
      }
      if (err.statusCode === 429) {
        return {
          success: false,
          error: "Sistem pembayaran sedang sibuk. Silakan tunggu sebentar lalu coba lagi.",
        };
      }
      console.error("[createMayarInvoiceAction] MayarError:", err.statusCode, err.message);
      return {
        success: false,
        error: "Gagal membuat QRIS pembayaran di Mayar. Silakan coba lagi.",
      };
    }

    console.error("[createMayarInvoiceAction] Unexpected error:", err);
    return {
      success: false,
      error: "Terjadi kendala saat membuat QRIS. Silakan coba lagi.",
    };
  }
}

/**
 * Mengambil state order checkout dari server (tanpa PII) agar reload halaman aman.
 */
export async function getCheckoutOrderStateAction(orderId: string): Promise<{
  success: boolean;
  data?: {
    orderId: string;
    status: "pending" | "paid" | "expired";
    basePrice: number;
    discountAmount: number;
    paymentFee: number;
    finalAmount: number;
    uniqueCode: number;
    paymentMethod: string;
    qrString: string | null;
    link: string | null;
    expiredAt: string | null;
    packageName: string;
    whatsappGroupUrl?: string | null;
  };
  error?: string;
}> {
  try {
    if (!isValidOrderId(orderId)) {
      return { success: false, error: "Order ID tidak valid." };
    }

    const supabaseAdmin = createServiceRoleClient();
    const { data: tx, error } = await supabaseAdmin
      .from("transactions")
      .select(`
        order_id,
        status,
        gross_amount,
        discount_amount,
        payment_fee,
        final_amount,
        unique_code,
        payment_method,
        payment_link,
        payment_detail,
        expired_at,
        created_at,
        packages:package_id ( name )
      `)
      .eq("order_id", orderId.trim())
      .maybeSingle();

    if (error || !tx) {
      return { success: false, error: "Pesanan tidak ditemukan." };
    }

    if (tx.status !== "paid" && isTxPastExpiry(tx)) {
      await cleanupExpiredUnpaidOrder(supabaseAdmin, orderId);
      return {
        success: false,
        error: "Waktu pembayaran 60 menit telah habis. Silakan daftar ulang.",
      };
    }

    const parsedDetail = parsePaymentDetail(tx.payment_detail);
    const normalizedStatus: "pending" | "paid" | "expired" =
      tx.status === "paid"
        ? "paid"
        : tx.status === "expired"
          ? "expired"
          : "pending";

    const fallbackExpiry = tx.created_at
      ? new Date(new Date(tx.created_at).getTime() + REGISTRATION_EXPIRY_MS).toISOString()
      : null;

    return {
      success: true,
      data: {
        orderId: tx.order_id,
        status: normalizedStatus,
        basePrice: Number(tx.gross_amount) || 0,
        discountAmount: Number(tx.discount_amount) || 0,
        paymentFee: Number(tx.payment_fee) || 0,
        finalAmount: Number(tx.final_amount) || 0,
        uniqueCode: Number(tx.unique_code) || 0,
        paymentMethod: tx.payment_method || "QRIS (Mayar)",
        qrString: parsedDetail?.qrString ?? null,
        link: tx.payment_link ?? null,
        expiredAt: tx.expired_at ?? fallbackExpiry,
        packageName: (tx.packages as any)?.name || "Panggung Kreator Membership",
        whatsappGroupUrl: normalizedStatus === "paid" ? await resolveMembershipGroupInvite() : null,
      },
    };
  } catch (err) {
    console.error("[getCheckoutOrderStateAction] Error:", err);
    return { success: false, error: "Gagal memuat status pesanan." };
  }
}

/**
 * Polling status pembayaran dari browser buyer.
 * Mengembalikan status saja (tanpa PII) dan menghormati TR-24 (jeda 15d di 2 menit pertama, 60d setelahnya).
 */
export async function checkPaymentStatusAction(orderId: string): Promise<{
  success: boolean;
  status?: "pending" | "paid" | "expired";
  whatsappGroupUrl?: string | null;
  error?: string;
}> {
  try {
    if (!isValidOrderId(orderId)) {
      return { success: false, error: "Order ID tidak valid." };
    }

    const supabaseAdmin = createServiceRoleClient();
    const { data: tx } = await supabaseAdmin
      .from("transactions")
      .select("status, created_at, expired_at")
      .eq("order_id", orderId.trim())
      .maybeSingle();

    if (!tx) {
      return { success: false, error: "Pesanan tidak ditemukan." };
    }

    if (tx.status === "paid") {
      return { success: true, status: "paid", whatsappGroupUrl: await resolveMembershipGroupInvite() };
    }
    if (tx.status === "expired") {
      await cleanupExpiredUnpaidOrder(supabaseAdmin, orderId);
      return { success: true, status: "expired" };
    }

    const ageMs = Date.now() - new Date(tx.created_at).getTime();
    const minGapSeconds = ageMs <= 2 * 60 * 1000 ? 15 : 60;

    const result = await checkAndSettleMayarOrder({
      orderIdOrTxId: orderId.trim(),
      source: "poll",
      minGapSeconds,
    });

    if (result.status === "not_found") {
      return { success: false, error: "Pesanan tidak ditemukan." };
    }

    if (result.status === "expired" || (result.status === "pending" && isTxPastExpiry(tx))) {
      await cleanupExpiredUnpaidOrder(supabaseAdmin, orderId);
      return { success: true, status: "expired" };
    }

    return {
      success: true,
      status: result.status,
      whatsappGroupUrl: result.status === "paid" ? await resolveMembershipGroupInvite() : null,
    };
  } catch (err) {
    console.error("[checkPaymentStatusAction] Error:", err);
    return { success: false, error: "Gagal memeriksa status pembayaran." };
  }
}

/**
 * Dipanggil otomatis ketika countdown 60 menit di halaman registrasi mencapai 00:00.
 * Memverifikasi dulu ke Mayar (jika ada invoice) agar pembayaran detik terakhir tetap ter-settle;
 * jika tetap belum dibayar, otomatis hapus data transaksi + members + auth.users agar email bebas dipakai lagi.
 */
export async function expireAndCleanupOrderAction(orderId: string): Promise<{
  success: boolean;
  status?: "paid" | "expired" | "pending";
  whatsappGroupUrl?: string | null;
}> {
  try {
    if (!isValidOrderId(orderId)) {
      return { success: false };
    }

    const supabaseAdmin = createServiceRoleClient();
    const { data: tx } = await supabaseAdmin
      .from("transactions")
      .select("id, status, member_id, mayar_transaction_id, expired_at, created_at")
      .eq("order_id", orderId.trim())
      .maybeSingle();

    if (!tx) {
      return { success: true, status: "expired" };
    }

    if (tx.status === "paid") {
      return { success: true, status: "paid", whatsappGroupUrl: await resolveMembershipGroupInvite() };
    }

    if (tx.mayar_transaction_id) {
      const checkRes = await checkAndSettleMayarOrder({
        orderIdOrTxId: orderId.trim(),
        source: "poll",
        minGapSeconds: 0,
      });
      if (checkRes.status === "paid") {
        return { success: true, status: "paid", whatsappGroupUrl: await resolveMembershipGroupInvite() };
      }
    }

    if (isTxPastExpiry(tx)) {
      await cleanupExpiredUnpaidOrder(supabaseAdmin, orderId);
      return { success: true, status: "expired" };
    }

    return { success: true, status: "pending" };
  } catch (err) {
    console.error("[expireAndCleanupOrderAction] Error:", err);
    return { success: false };
  }
}

/**
 * Admin Action untuk tombol "Cek Status Mayar" di /admin/payment.
 * Memverifikasi status ke API Mayar (TR-21) lalu settle otomatis bila sudah `paid`.
 */
export async function checkMayarStatusAdminAction(txId: string): Promise<{
  success: boolean;
  status?: "pending" | "paid" | "expired";
  settled?: boolean;
  message?: string;
  error?: string;
}> {
  try {
    const allowed = await checkPermission("payment", "edit", "button");
    if (!allowed) {
      return {
        success: false,
        error: "Anda tidak memiliki izin untuk memeriksa status pembayaran.",
      };
    }

    if (!txId || typeof txId !== "string") {
      return { success: false, error: "ID transaksi tidak valid." };
    }

    const result = await checkAndSettleMayarOrder({
      orderIdOrTxId: txId.trim(),
      source: "admin_check",
      minGapSeconds: 10,
    });

    if (result.status === "not_found") {
      return { success: false, error: "Transaksi tidak ditemukan." };
    }

    revalidatePath("/admin/payment");

    if (result.rateLimited) {
      return { success: false, error: result.error };
    }

    if (result.error) {
      return {
        success: false,
        error: "Sinkronisasi pembayaran gagal. Status transaksi belum diperbarui.",
      };
    }

    if (result.status === "paid") {
      return {
        success: true,
        status: "paid",
        settled: result.settled,
        message: result.settled
          ? "Pembayaran terverifikasi lunas dari Mayar. Akun member aktif & kredensial dikirim."
          : "Transaksi sudah berstatus lunas.",
      };
    }

    if (result.status === "expired") {
      return {
        success: true,
        status: "expired",
        message: "Invoice QRIS sudah kedaluwarsa di Mayar.",
      };
    }

    return {
      success: true,
      status: "pending",
      message: result.checkedProvider
        ? "Pembayaran masih berstatus menunggu di Mayar."
        : "Baru saja dicek beberapa detik lalu, status masih menunggu.",
    };
  } catch (err) {
    console.error("[checkMayarStatusAdminAction] Error:", err);
    return {
      success: false,
      error: "Terjadi kesalahan saat memeriksa status ke Mayar.",
    };
  }
}

/**
 * Menghapus transaksi yang BELUM dibayar (pending/expired/failed) dari halaman Admin Payment.
 * Menolak keras penghapusan transaksi yang sudah lunas (paid).
 */
export async function deleteUnpaidTransactionAction(transactionId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    if (!transactionId) {
      return { success: false, error: "ID transaksi tidak valid." };
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Sesi tidak valid. Silakan login kembali." };
    }

    const { data: adminMember } = await supabase
      .from("members")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!adminMember || adminMember.role !== "admin") {
      return { success: false, error: "Akses ditolak. Hanya admin yang dapat menghapus transaksi." };
    }

    const supabaseAdmin = createServiceRoleClient();
    const { data: tx, error: fetchErr } = await supabaseAdmin
      .from("transactions")
      .select("id, status, member_id")
      .eq("id", transactionId)
      .maybeSingle();

    if (fetchErr || !tx) {
      return { success: false, error: "Transaksi tidak ditemukan." };
    }

    if (tx.status === "paid") {
      return {
        success: false,
        error: "Transaksi yang sudah lunas tidak dapat dihapus.",
      };
    }

    const { error: deleteErr } = await supabaseAdmin
      .from("transactions")
      .delete()
      .eq("id", transactionId)
      .neq("status", "paid");

    if (deleteErr) {
      console.error("[deleteUnpaidTransactionAction] Delete error:", deleteErr.message);
      return { success: false, error: "Gagal menghapus transaksi." };
    }

    // Jika member terkait belum pernah bayar, bukan admin, dan tidak punya transaksi lain,
    // bersihkan juga record members & auth.users agar email bisa didaftarkan ulang.
    if (tx.member_id) {
      const [{ data: memberRow }, { count: remainingTxCount }] = await Promise.all([
        supabaseAdmin
          .from("members")
          .select("id, role, payment_status")
          .eq("id", tx.member_id)
          .maybeSingle(),
        supabaseAdmin
          .from("transactions")
          .select("id", { count: "exact", head: true })
          .eq("member_id", tx.member_id),
      ]);

      const isSafeToRemoveMember =
        memberRow &&
        memberRow.role !== "admin" &&
        memberRow.payment_status !== "paid" &&
        (remainingTxCount ?? 0) === 0;

      if (isSafeToRemoveMember) {
        await supabaseAdmin.from("members").delete().eq("id", tx.member_id);
        await supabaseAdmin.auth.admin.deleteUser(tx.member_id);
      }
    }

    revalidatePath("/admin/payment");
    revalidatePath("/admin/members");
    return { success: true };
  } catch (err) {
    console.error("[deleteUnpaidTransactionAction] Error:", err);
    return { success: false, error: "Terjadi kesalahan saat menghapus transaksi." };
  }
}

/**
 * Menghapus data transaksi (baik pending, expired, maupun paid) dari halaman Admin Payment.
 * Jika transaksi belum dibayar dan member belum aktif & tidak punya transaksi lain, akun member ikut dibersihkan.
 * Jika transaksi sudah lunas (paid), hanya data transaksi yang dihapus dan akun member tetap dipertahankan.
 */
export async function deleteTransactionAdminAction(transactionId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    if (!transactionId) {
      return { success: false, error: "ID transaksi tidak valid." };
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Sesi tidak valid. Silakan login kembali." };
    }

    const { data: adminMember } = await supabase
      .from("members")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!adminMember || adminMember.role !== "admin") {
      return { success: false, error: "Akses ditolak. Hanya admin yang dapat menghapus transaksi." };
    }

    const supabaseAdmin = createServiceRoleClient();
    const { data: tx, error: fetchErr } = await supabaseAdmin
      .from("transactions")
      .select("id, status, member_id")
      .eq("id", transactionId)
      .maybeSingle();

    if (fetchErr || !tx) {
      return { success: false, error: "Transaksi tidak ditemukan." };
    }

    const wasPaid = tx.status === "paid";

    const { error: deleteErr } = await supabaseAdmin
      .from("transactions")
      .delete()
      .eq("id", transactionId);

    if (deleteErr) {
      console.error("[deleteTransactionAdminAction] Delete error:", deleteErr.message);
      return { success: false, error: "Gagal menghapus data transaksi." };
    }

    // Jika transaksi yang dihapus belum dibayar, bersihkan member terkait jika memang belum pernah bayar & tidak punya transaksi lain
    if (!wasPaid && tx.member_id) {
      const [{ data: memberRow }, { count: remainingTxCount }] = await Promise.all([
        supabaseAdmin
          .from("members")
          .select("id, role, payment_status")
          .eq("id", tx.member_id)
          .maybeSingle(),
        supabaseAdmin
          .from("transactions")
          .select("id", { count: "exact", head: true })
          .eq("member_id", tx.member_id),
      ]);

      const isSafeToRemoveMember =
        memberRow &&
        memberRow.role !== "admin" &&
        memberRow.payment_status !== "paid" &&
        (remainingTxCount ?? 0) === 0;

      if (isSafeToRemoveMember) {
        await supabaseAdmin.from("members").delete().eq("id", tx.member_id);
        await supabaseAdmin.auth.admin.deleteUser(tx.member_id);
      }
    }

    revalidatePath("/admin/payment");
    revalidatePath("/admin/members");
    revalidatePath("/admin/revenue");
    return { success: true };
  } catch (err) {
    console.error("[deleteTransactionAdminAction] Error:", err);
    return { success: false, error: "Terjadi kesalahan saat menghapus data transaksi." };
  }
}


