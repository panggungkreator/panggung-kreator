import "server-only";

import { createServiceRoleClient } from "@/lib/supabase/service-role";

export const WHATSAPP_GROUP_SETTING_KEY = "whatsapp_membership_invite_url";

export function parseMembershipGroupInviteUrl(raw?: string | null): string | null {
  const value = raw?.trim();
  if (!value) return null;

  try {
    const url = new URL(value);
    return url.origin === "https://chat.whatsapp.com" && /^\/[A-Za-z0-9]+\/?$/.test(url.pathname)
      ? `${url.origin}${url.pathname.replace(/\/+$/, "")}`
      : null;
  } catch {
    return null;
  }
}

/**
 * Synchronous env-only fallback reader.
 */
export function getMembershipGroupInvite(): string | null {
  return parseMembershipGroupInviteUrl(process.env.WHATSAPP_MEMBERSHIP_INVITE_URL);
}

/**
 * Dynamic resolver: reads `whatsapp_membership_invite_url` from `system_settings`
 * first, then falls back to `WHATSAPP_MEMBERSHIP_INVITE_URL` env variable.
 */
export async function resolveMembershipGroupInvite(): Promise<string | null> {
  try {
    const supabase = createServiceRoleClient();
    const { data, error } = await supabase
      .from("system_settings")
      .select("value")
      .eq("key", WHATSAPP_GROUP_SETTING_KEY)
      .maybeSingle();

    if (!error && data && typeof data.value === "string") {
      const parsed = parseMembershipGroupInviteUrl(data.value);
      if (parsed) return parsed;
    }
  } catch {
    // Fallback gracefully to env variable (e.g. in unit tests or transient DB error)
  }

  return getMembershipGroupInvite();
}
