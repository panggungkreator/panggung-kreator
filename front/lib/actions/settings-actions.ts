"use server";

import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { syncDualOperation } from "@/lib/supabase/dual-sync";
import { revalidatePath } from "next/cache";
import {
  DEFAULT_ATTENDANCE_EMAIL_SETTINGS,
  isAttendanceEmailCopy,
  type AttendanceEmailSettings,
} from "@/lib/email-templates/attendance-confirmation";
import {
  DEFAULT_PAYMENT_FEE_SETTINGS,
  type GlobalPaymentFeeSettings,
} from "@/lib/payments/fee-config";
import {
  getMembershipGroupInvite,
  parseMembershipGroupInviteUrl,
  WHATSAPP_GROUP_SETTING_KEY,
} from "@/lib/payments/membership-whatsapp";

// ═══ PAGINATION LIMIT SETTINGS ═══

export async function getPaginationLimitSettingAction(): Promise<number> {
  try {
    const supabase = createServiceRoleClient();
    const { data, error } = await supabase
      .from("system_settings")
      .select("value")
      .eq("key", "pagination_limit")
      .maybeSingle();

    if (error) {
      console.warn("system_settings pagination_limit error:", error.message);
    }

    if (data && data.value) {
      const parsed = parseInt(String(data.value), 10);
      if (!isNaN(parsed) && parsed > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn("getPaginationLimitSettingAction fallback to 10:", err);
  }
  return 10;
}

export async function savePaginationLimitSettingAction(limit: number) {
  try {
    const safeLimit = Math.max(1, Math.min(100, limit || 10));
    const now = new Date().toISOString();

    const { devResult, error } = await syncDualOperation(async (client) => {
      const { error: upsertErr } = await client
        .from("system_settings")
        .upsert(
          {
            key: "pagination_limit",
            value: String(safeLimit),
            updated_at: now,
          },
          { onConflict: "key" }
        );
      if (upsertErr) throw upsertErr;
      return true;
    });

    if (error) {
      return { success: false, error: error.message || "Gagal menyimpan limit pagination." };
    }

    // Log admin activity
    try {
      const { logAdminActivity } = await import("@/lib/actions/log-actions");
      await logAdminActivity({
        action: "UPDATE",
        module: "Settings",
        targetId: "pagination_limit",
        description: `Mengubah limit pagination menjadi ${safeLimit} baris per halaman`,
        oldData: null,
        newData: { pagination_limit: safeLimit },
      });
    } catch (logErr) {
      console.warn("Notice: Gagal mencatat log setting pagination:", logErr);
    }

    return { success: true, limit: safeLimit };
  } catch (err: any) {
    console.error("savePaginationLimitSettingAction error:", err);
    return { success: false, error: err.message || "Gagal menyimpan pagination limit." };
  }
}

// ═══ ATTENDANCE EMAIL SETTINGS ═══

export interface ReferralCommissionSettings {
  mode: "flat" | "percentage";
  flatAmount: string;
  percentage: string;
}

export async function getAttendanceEmailSettingsAction(): Promise<AttendanceEmailSettings> {
  const defaults = DEFAULT_ATTENDANCE_EMAIL_SETTINGS;
  try {
    const { data, error } = await createServiceRoleClient()
      .from("system_settings")
      .select("key, value")
      .in("key", ["attendance_email_enabled", "attendance_email_copy"]);

    if (error) throw error;

    const enabled = data.find((setting) => setting.key === "attendance_email_enabled")?.value;
    const savedCopy = data.find((setting) => setting.key === "attendance_email_copy")?.value;
    let copy = defaults.copy;
    if (typeof savedCopy === "string") {
      try {
        const parsed: unknown = JSON.parse(savedCopy);
        if (isAttendanceEmailCopy(parsed)) copy = parsed;
      } catch {
        console.warn("[attendance-email] Invalid saved template");
      }
    }

    return {
      enabled: enabled == null ? defaults.enabled : enabled === "true" || enabled === true,
      copy,
    };
  } catch (error) {
    console.warn("[attendance-email] Could not read settings:", error);
    return defaults;
  }
}

export async function saveAttendanceEmailSettingsAction(settings: AttendanceEmailSettings) {
  try {
    const client = await createClient();
    const { data: { user } } = await client.auth.getUser();
    if (!user) return { success: false, error: "Silakan masuk sebagai admin." };

    const { data: member } = await client.from("members").select("role").eq("id", user.id).maybeSingle();
    if (member?.role !== "admin") {
      return { success: false, error: "Pengaturan email absensi hanya dapat diubah oleh admin." };
    }

    if (typeof settings?.enabled !== "boolean" || !isAttendanceEmailCopy(settings.copy)) {
      return { success: false, error: "Isi subjek dan pesan email sesuai batas karakter." };
    }

    const updatedAt = new Date().toISOString();
    await syncDualOperation(async (db) => {
      const { error } = await db.from("system_settings").upsert([
        { key: "attendance_email_enabled", value: String(settings.enabled), updated_at: updatedAt },
        { key: "attendance_email_copy", value: JSON.stringify(settings.copy), updated_at: updatedAt },
      ], { onConflict: "key" });
      if (error) throw error;
    });

    return { success: true };
  } catch (error) {
    console.error("[attendance-email] Could not save settings:", error);
    return { success: false, error: "Gagal menyimpan pengaturan email absensi." };
  }
}

export async function getReferralCommissionSettingsAction(): Promise<ReferralCommissionSettings> {
  const defaultSettings: ReferralCommissionSettings = {
    mode: "flat",
    flatAmount: "10000",
    percentage: "10",
  };

  try {
    const supabase = createServiceRoleClient();
    const { data, error } = await supabase
      .from("system_settings")
      .select("key, value")
      .in("key", [
        "referral_reward_mode",
        "referral_reward_flat_amount",
        "referral_reward_percentage",
      ]);

    if (error) {
      console.warn("getReferralCommissionSettingsAction query error:", error.message);
    }

    if (data && data.length > 0) {
      const map = Object.fromEntries(data.map((item) => [item.key, item.value]));
      return {
        mode: map["referral_reward_mode"] === "percentage" ? "percentage" : "flat",
        flatAmount: map["referral_reward_flat_amount"] || defaultSettings.flatAmount,
        percentage: map["referral_reward_percentage"] || defaultSettings.percentage,
      };
    }
  } catch (err) {
    console.warn("getReferralCommissionSettingsAction error, fallback to defaults:", err);
  }
  return defaultSettings;
}

export async function saveReferralCommissionSettingsAction(settings: ReferralCommissionSettings) {
  try {
    const now = new Date().toISOString();
    const rows = [
      { key: "referral_reward_mode", value: settings.mode, updated_at: now },
      { key: "referral_reward_flat_amount", value: settings.flatAmount, updated_at: now },
      { key: "referral_reward_percentage", value: settings.percentage, updated_at: now },
    ];

    await syncDualOperation(async (client) => {
      const { error } = await client
        .from("system_settings")
        .upsert(rows, { onConflict: "key" });
      if (error) throw error;
      return true;
    });

    // Log admin activity
    try {
      const { logAdminActivity } = await import("@/lib/actions/log-actions");
      await logAdminActivity({
        action: "UPDATE",
        module: "Settings",
        targetId: "referral_commission",
        description: `Mengubah pengaturan komisi referral: Mode ${settings.mode} (${settings.mode === "percentage" ? `${settings.percentage}%` : `Rp ${Number(settings.flatAmount).toLocaleString("id-ID")}`})`,
        oldData: null,
        newData: settings,
      });
    } catch (logErr) {
      console.warn("Notice: Gagal mencatat log setting komisi:", logErr);
    }

    return { success: true, settings };
  } catch (err: any) {
    console.error("saveReferralCommissionSettingsAction error:", err);
    return { success: false, error: err.message || "Gagal menyimpan ke database." };
  }
}

// ═══ TAB VISIBILITY SETTINGS ═══

export interface TabVisibilitySettings {
  tab_attendance_enabled: boolean;
  tab_portfolio_enabled: boolean;
  tab_affiliate_enabled: boolean;
}

export async function getTabVisibilitySettingsAction(): Promise<TabVisibilitySettings> {
  const defaultSettings: TabVisibilitySettings = {
    tab_attendance_enabled: true,
    tab_portfolio_enabled: true,
    tab_affiliate_enabled: true,
  };

  try {
    const supabase = createServiceRoleClient();
    const { data, error } = await supabase
      .from("system_settings")
      .select("key, value")
      .in("key", [
        "tab_attendance_enabled",
        "tab_portfolio_enabled",
        "tab_affiliate_enabled",
      ]);

    if (error) {
      console.warn("getTabVisibilitySettingsAction query error:", error.message);
    }

    if (data && data.length > 0) {
      const map = Object.fromEntries(data.map((item) => [item.key, item.value]));
      return {
        tab_attendance_enabled: map["tab_attendance_enabled"] !== "false",
        tab_portfolio_enabled: map["tab_portfolio_enabled"] !== "false",
        tab_affiliate_enabled: map["tab_affiliate_enabled"] !== "false",
      };
    }
  } catch (err) {
    console.warn("getTabVisibilitySettingsAction error, fallback to defaults:", err);
  }

  return defaultSettings;
}

export async function saveTabVisibilitySettingsAction(settings: TabVisibilitySettings) {
  try {
    const now = new Date().toISOString();
    const rows = [
      { key: "tab_attendance_enabled", value: settings.tab_attendance_enabled ? "true" : "false", updated_at: now },
      { key: "tab_portfolio_enabled", value: settings.tab_portfolio_enabled ? "true" : "false", updated_at: now },
      { key: "tab_affiliate_enabled", value: settings.tab_affiliate_enabled ? "true" : "false", updated_at: now },
    ];

    await syncDualOperation(async (client) => {
      const { error } = await client
        .from("system_settings")
        .upsert(rows, { onConflict: "key" });
      if (error) throw error;
      return true;
    });

    // Log admin activity
    try {
      const { logAdminActivity } = await import("@/lib/actions/log-actions");
      await logAdminActivity({
        action: "UPDATE",
        module: "Settings",
        targetId: "tab_visibility",
        description: `Mengubah visibilitas tab member: Absensi=${settings.tab_attendance_enabled}, Portofolio=${settings.tab_portfolio_enabled}, Afiliasi=${settings.tab_affiliate_enabled}`,
        oldData: null,
        newData: settings,
      });
    } catch (logErr) {
      console.warn("Notice: Gagal mencatat log setting tab visibility:", logErr);
    }

    return { success: true, settings };
  } catch (err: any) {
    console.error("saveTabVisibilitySettingsAction error:", err);
    return { success: false, error: err.message || "Gagal menyimpan ke database." };
  }
}

// ═══ CHECKOUT FEATURE VISIBILITY SETTINGS ═══

export async function getCheckoutEnabledSettingAction(): Promise<boolean> {
  try {
    const supabase = createServiceRoleClient();
    const { data, error } = await supabase
      .from("system_settings")
      .select("value")
      .eq("key", "checkout_enabled")
      .maybeSingle();

    if (error) {
      console.warn("system_settings query checkout_enabled error:", error.message);
    }

    if (data && data.value !== undefined && data.value !== null) {
      return data.value === "true" || data.value === true;
    }
  } catch (err) {
    console.warn("system_settings table query checkout_enabled error, fallback to true:", err);
  }
  return true; // Default: checkout aktif
}

export async function saveCheckoutEnabledSettingAction(enabled: boolean) {
  try {
    const now = new Date().toISOString();
    await syncDualOperation(async (client) => {
      const { error } = await client
        .from("system_settings")
        .upsert(
          {
            key: "checkout_enabled",
            value: enabled ? "true" : "false",
            updated_at: now,
          },
          { onConflict: "key" }
        );
      if (error) throw error;
      return true;
    });

    // Log admin activity
    try {
      const { logAdminActivity } = await import("@/lib/actions/log-actions");
      await logAdminActivity({
        action: "UPDATE",
        module: "Settings",
        targetId: "checkout_enabled",
        description: `Mengubah status visibilitas fitur checkout: ${enabled ? "Aktif (Tampil)" : "Nonaktif / Disembunyikan (Not Found)"}`,
        oldData: null,
        newData: { checkout_enabled: enabled },
      });
    } catch (logErr) {
      console.warn("Notice: Gagal mencatat log setting checkout:", logErr);
    }

    revalidatePath("/");
    revalidatePath("/registration");
    revalidatePath("/checkout");
    revalidatePath("/akademi");
    revalidatePath("/admin/settings");

    return { success: true, enabled };
  } catch (err: any) {
    console.error("saveCheckoutEnabledSettingAction error:", err);
    return { success: false, error: err.message || "Gagal menyimpan pengaturan checkout ke database." };
  }
}

// ═══ GLOBAL PAYMENT / ADMIN FEE SETTINGS ═══

export async function getPaymentFeeSettingsAction(): Promise<GlobalPaymentFeeSettings> {
  try {
    const supabase = createServiceRoleClient();
    const { data, error } = await supabase
      .from("system_settings")
      .select("key, value")
      .in("key", [
        "payment_fee_mode",
        "payment_fee_flat_amount",
        "payment_fee_percentage",
      ]);

    if (error) {
      console.warn("getPaymentFeeSettingsAction query error:", error.message);
    }

    if (data && data.length > 0) {
      const map = Object.fromEntries(data.map((item) => [item.key, item.value]));
      return {
        mode: map["payment_fee_mode"] === "percentage" ? "percentage" : "flat",
        flatAmount:
          map["payment_fee_flat_amount"] !== undefined && map["payment_fee_flat_amount"] !== null
            ? String(map["payment_fee_flat_amount"])
            : DEFAULT_PAYMENT_FEE_SETTINGS.flatAmount,
        percentage:
          map["payment_fee_percentage"] !== undefined && map["payment_fee_percentage"] !== null
            ? String(map["payment_fee_percentage"])
            : DEFAULT_PAYMENT_FEE_SETTINGS.percentage,
      };
    }
  } catch (err) {
    console.warn("getPaymentFeeSettingsAction error, fallback to defaults:", err);
  }
  return DEFAULT_PAYMENT_FEE_SETTINGS;
}

export async function savePaymentFeeSettingsAction(settings: GlobalPaymentFeeSettings) {
  try {
    const client = await createClient();
    const { data: { user } } = await client.auth.getUser();
    if (!user) return { success: false, error: "Silakan masuk sebagai admin." };

    const { data: member } = await client
      .from("members")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    if (member?.role !== "admin") {
      return { success: false, error: "Pengaturan biaya admin hanya dapat diubah oleh admin." };
    }

    const safeMode = settings.mode === "percentage" ? "percentage" : "flat";
    const parsedFlat = Math.max(0, Math.round(Number(settings.flatAmount) || 0));
    const parsedPct = Math.min(100, Math.max(0, Number(String(settings.percentage).replace(",", ".")) || 0));

    const normalized: GlobalPaymentFeeSettings = {
      mode: safeMode,
      flatAmount: String(parsedFlat),
      percentage: String(parsedPct),
    };

    const now = new Date().toISOString();
    const rows = [
      { key: "payment_fee_mode", value: normalized.mode, updated_at: now },
      { key: "payment_fee_flat_amount", value: normalized.flatAmount, updated_at: now },
      { key: "payment_fee_percentage", value: normalized.percentage, updated_at: now },
    ];

    await syncDualOperation(async (db) => {
      const { error } = await db
        .from("system_settings")
        .upsert(rows, { onConflict: "key" });
      if (error) throw error;
      return true;
    });

    try {
      const { logAdminActivity } = await import("@/lib/actions/log-actions");
      await logAdminActivity({
        adminId: user.id,
        action: "UPDATE",
        module: "Settings",
        targetId: "payment_fee",
        description: `Mengubah pengaturan biaya admin global: Mode ${normalized.mode} (${normalized.mode === "percentage" ? `${normalized.percentage}%` : `Rp ${parsedFlat.toLocaleString("id-ID")}`})`,
        oldData: null,
        newData: normalized,
      });
    } catch (logErr) {
      console.warn("Notice: Gagal mencatat log setting payment fee:", logErr);
    }

    revalidatePath("/registration");
    revalidatePath("/checkout");
    revalidatePath("/admin/settings");
    revalidatePath("/admin/packages");

    return { success: true, settings: normalized };
  } catch (err: any) {
    console.error("savePaymentFeeSettingsAction error:", err);
    return { success: false, error: err.message || "Gagal menyimpan pengaturan biaya admin." };
  }
}

// ═══ WHATSAPP GROUP INVITE SETTINGS ═══

export interface WhatsAppGroupSettings {
  inviteUrl: string;
  envFallbackUrl: string | null;
}

export async function getWhatsAppGroupSettingsAction(): Promise<WhatsAppGroupSettings> {
  const envFallbackUrl = getMembershipGroupInvite();
  try {
    const supabase = createServiceRoleClient();
    const { data, error } = await supabase
      .from("system_settings")
      .select("value")
      .eq("key", WHATSAPP_GROUP_SETTING_KEY)
      .maybeSingle();

    if (error) {
      console.warn("getWhatsAppGroupSettingsAction query error:", error.message);
    }

    if (data && typeof data.value === "string") {
      return {
        inviteUrl: data.value.trim(),
        envFallbackUrl,
      };
    }
  } catch (err) {
    console.warn("getWhatsAppGroupSettingsAction error:", err);
  }

  return {
    inviteUrl: "",
    envFallbackUrl,
  };
}

export async function saveWhatsAppGroupSettingsAction(rawInviteUrl: string) {
  try {
    const client = await createClient();
    const { data: { user } } = await client.auth.getUser();
    if (!user) return { success: false, error: "Silakan masuk sebagai admin." };

    const { data: member } = await client
      .from("members")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    if (member?.role !== "admin") {
      return { success: false, error: "Pengaturan grup WhatsApp hanya dapat diubah oleh admin." };
    }

    const trimmed = (rawInviteUrl || "").trim();
    let normalized = "";

    if (trimmed.length > 0) {
      const parsed = parseMembershipGroupInviteUrl(trimmed);
      if (!parsed) {
        return {
          success: false,
          error:
            "Format link grup WhatsApp tidak valid. Gunakan link resmi seperti https://chat.whatsapp.com/AbCdEf123456",
        };
      }
      normalized = parsed;
    }

    const now = new Date().toISOString();
    await syncDualOperation(async (db) => {
      const { error } = await db
        .from("system_settings")
        .upsert(
          {
            key: WHATSAPP_GROUP_SETTING_KEY,
            value: normalized,
            updated_at: now,
          },
          { onConflict: "key" }
        );
      if (error) throw error;
      return true;
    });

    try {
      const { logAdminActivity } = await import("@/lib/actions/log-actions");
      await logAdminActivity({
        adminId: user.id,
        action: "UPDATE",
        module: "Settings",
        targetId: WHATSAPP_GROUP_SETTING_KEY,
        description: normalized
          ? "Memperbarui link undangan Grup WhatsApp Member"
          : "Mengosongkan link undangan Grup WhatsApp Member",
        oldData: null,
        newData: { configured: Boolean(normalized) },
      });
    } catch (logErr) {
      console.warn("Notice: Gagal mencatat log setting WhatsApp group:", logErr);
    }

    revalidatePath("/registration");
    revalidatePath("/myprofile");
    revalidatePath("/admin/settings");

    return { success: true, inviteUrl: normalized };
  } catch (err: any) {
    console.error("saveWhatsAppGroupSettingsAction error:", err);
    return { success: false, error: err.message || "Gagal menyimpan link grup WhatsApp." };
  }
}

// ═══ PUBLIC PAGES VISIBILITY SETTINGS ═══

export interface PublicPagesVisibilitySettings {
  page_tentang_enabled: boolean;
  page_acara_enabled: boolean;
  page_talent_enabled: boolean;
  page_kolaborasi_enabled: boolean;
  unavailable_message: string;
}

const DEFAULT_PAGE_UNAVAILABLE_MESSAGE =
  "Mohon maaf, halaman ini sedang dalam tahap pembaruan atau sementara tidak tersedia. Silakan kembali lagi nanti.";

export async function getPublicPagesVisibilitySettingsAction(): Promise<PublicPagesVisibilitySettings> {
  const defaults: PublicPagesVisibilitySettings = {
    page_tentang_enabled: true,
    page_acara_enabled: true,
    page_talent_enabled: true,
    page_kolaborasi_enabled: true,
    unavailable_message: DEFAULT_PAGE_UNAVAILABLE_MESSAGE,
  };

  try {
    const supabase = createServiceRoleClient();
    const { data, error } = await supabase
      .from("system_settings")
      .select("key, value")
      .in("key", [
        "page_tentang_enabled",
        "page_acara_enabled",
        "page_talent_enabled",
        "page_kolaborasi_enabled",
        "page_unavailable_message",
      ]);

    if (error) {
      console.warn("getPublicPagesVisibilitySettingsAction query error:", error.message);
    }

    if (data && data.length > 0) {
      const map = Object.fromEntries(data.map((item) => [item.key, item.value]));
      const customMsg =
        typeof map["page_unavailable_message"] === "string" &&
        map["page_unavailable_message"].trim().length > 0
          ? map["page_unavailable_message"].trim()
          : DEFAULT_PAGE_UNAVAILABLE_MESSAGE;

      return {
        page_tentang_enabled: map["page_tentang_enabled"] !== "false",
        page_acara_enabled: map["page_acara_enabled"] !== "false",
        page_talent_enabled: map["page_talent_enabled"] !== "false",
        page_kolaborasi_enabled: map["page_kolaborasi_enabled"] !== "false",
        unavailable_message: customMsg,
      };
    }
  } catch (err) {
    console.warn("getPublicPagesVisibilitySettingsAction error, fallback to defaults:", err);
  }

  return defaults;
}

export async function savePublicPagesVisibilitySettingsAction(
  settings: PublicPagesVisibilitySettings
) {
  try {
    const client = await createClient();
    const { data: { user } } = await client.auth.getUser();
    if (!user) return { success: false, error: "Silakan masuk sebagai admin." };

    const { data: member } = await client
      .from("members")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    if (member?.role !== "admin") {
      return { success: false, error: "Pengaturan halaman publik hanya dapat diubah oleh admin." };
    }

    const cleanMessage =
      (settings.unavailable_message || "").trim().slice(0, 400) ||
      DEFAULT_PAGE_UNAVAILABLE_MESSAGE;

    const normalized: PublicPagesVisibilitySettings = {
      page_tentang_enabled: Boolean(settings.page_tentang_enabled),
      page_acara_enabled: Boolean(settings.page_acara_enabled),
      page_talent_enabled: Boolean(settings.page_talent_enabled),
      page_kolaborasi_enabled: Boolean(settings.page_kolaborasi_enabled),
      unavailable_message: cleanMessage,
    };

    const now = new Date().toISOString();
    const rows = [
      { key: "page_tentang_enabled", value: normalized.page_tentang_enabled ? "true" : "false", updated_at: now },
      { key: "page_acara_enabled", value: normalized.page_acara_enabled ? "true" : "false", updated_at: now },
      { key: "page_talent_enabled", value: normalized.page_talent_enabled ? "true" : "false", updated_at: now },
      { key: "page_kolaborasi_enabled", value: normalized.page_kolaborasi_enabled ? "true" : "false", updated_at: now },
      { key: "page_unavailable_message", value: normalized.unavailable_message, updated_at: now },
    ];

    await syncDualOperation(async (db) => {
      const { error } = await db
        .from("system_settings")
        .upsert(rows, { onConflict: "key" });
      if (error) throw error;
      return true;
    });

    try {
      const { logAdminActivity } = await import("@/lib/actions/log-actions");
      await logAdminActivity({
        adminId: user.id,
        action: "UPDATE",
        module: "Settings",
        targetId: "public_pages_visibility",
        description: `Mengubah visibilitas halaman publik: Tentang=${normalized.page_tentang_enabled}, Acara=${normalized.page_acara_enabled}, Performer=${normalized.page_talent_enabled}, Kolaborasi=${normalized.page_kolaborasi_enabled}`,
        oldData: null,
        newData: normalized,
      });
    } catch (logErr) {
      console.warn("Notice: Gagal mencatat log setting public pages:", logErr);
    }

    revalidatePath("/", "layout");
    revalidatePath("/tentang");
    revalidatePath("/acara");
    revalidatePath("/talent");
    revalidatePath("/kolaborasi");
    revalidatePath("/admin/settings");

    return { success: true, settings: normalized };
  } catch (err: any) {
    console.error("savePublicPagesVisibilitySettingsAction error:", err);
    return { success: false, error: err.message || "Gagal menyimpan pengaturan halaman publik." };
  }
}


