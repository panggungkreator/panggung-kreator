import { createClient } from "@/lib/supabase/server";
import {
  resolveSafePartnerHref,
  sanitizePartnerExternalUrl,
  sanitizePartnerInstagramUrl,
  sanitizePartnerLogoUrl,
  type HomePartnerHighlight,
} from "./partner-links";

export { resolveSafePartnerHref, type HomePartnerHighlight };

export const PUBLIC_PARTNER_COLUMNS = [
  "id",
  "name",
  "type",
  "logo_url",
  "logo_dark_white",
  "description",
  "website_url",
  "instagram_url",
  "is_featured",
].join(", ");

export const PUBLIC_PARTNER_COLUMNS_LEGACY = [
  "id",
  "name",
  "type",
  "logo_url",
  "description",
  "website_url",
  "instagram_url",
  "is_featured",
].join(", ");

export const PUBLIC_PARTNERS_LIMIT = 24;

export interface RawPartnerRow {
  id?: unknown;
  name?: unknown;
  type?: unknown;
  logo_url?: unknown;
  logo_dark_white?: unknown;
  description?: unknown;
  website_url?: unknown;
  instagram_url?: unknown;
  is_featured?: unknown;
  is_active?: unknown;
  order_index?: unknown;
}

export interface PublicPartnersResult {
  status: "ok" | "error";
  partners: HomePartnerHighlight[];
}

const DUMMY_DESCRIPTION_PATTERN = /lorem ipsum|dummy text/i;

export function mapPublicPartners(
  rows: readonly RawPartnerRow[] | null | undefined,
  limit = PUBLIC_PARTNERS_LIMIT
): HomePartnerHighlight[] {
  if (!Array.isArray(rows) || rows.length === 0) return [];

  const seenIds = new Set<string>();
  const result: HomePartnerHighlight[] = [];

  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    if (row.is_active === false) continue;

    const id = typeof row.id === "string" || typeof row.id === "number" ? String(row.id).trim() : "";
    const name = typeof row.name === "string" ? row.name.trim() : "";
    if (!id || !name || seenIds.has(id)) continue;

    const description = typeof row.description === "string" ? row.description.trim() : "";
    if (DUMMY_DESCRIPTION_PATTERN.test(description)) continue;

    seenIds.add(id);
    result.push({
      id,
      name,
      type:
        typeof row.type === "string" && row.type.trim()
          ? row.type.trim().toLowerCase()
          : "lainnya",
      logo_url: sanitizePartnerLogoUrl(row.logo_url),
      logo_dark_white:
        typeof row.logo_dark_white === "boolean" ? row.logo_dark_white : null,
      description,
      website_url: sanitizePartnerExternalUrl(row.website_url),
      instagram_url: sanitizePartnerInstagramUrl(row.instagram_url),
      is_featured: Boolean(row.is_featured),
    });

    if (result.length >= limit) break;
  }

  return result;
}

export function selectFeaturedPartner(
  partners: readonly HomePartnerHighlight[]
): HomePartnerHighlight | null {
  const candidate = partners.find((p) => p.description.length >= 20);
  return candidate ?? null;
}

type PartnersSupabaseClient = Awaited<ReturnType<typeof createClient>>;

export async function listPublicPartners(
  injectedClient?: PartnersSupabaseClient
): Promise<PublicPartnersResult> {
  try {
    const supabase = injectedClient ?? (await createClient());
    let { data, error } = await supabase
      .from("partners")
      .select(PUBLIC_PARTNER_COLUMNS)
      .eq("is_active", true)
      .order("order_index", { ascending: true })
      .order("is_featured", { ascending: false })
      .limit(PUBLIC_PARTNERS_LIMIT);

    if (error && /logo_dark_white/i.test(error.message)) {
      const fallback = await supabase
        .from("partners")
        .select(PUBLIC_PARTNER_COLUMNS_LEGACY)
        .eq("is_active", true)
        .order("order_index", { ascending: true })
        .order("is_featured", { ascending: false })
        .limit(PUBLIC_PARTNERS_LIMIT);
      data = fallback.data as typeof data;
      error = fallback.error;
    }

    if (error) {
      console.error("[listPublicPartners] query error:", error.message);
      return { status: "error", partners: [] };
    }

    const partners = mapPublicPartners(
      (data as unknown as RawPartnerRow[] | null) ?? [],
      PUBLIC_PARTNERS_LIMIT
    );
    return { status: "ok", partners };
  } catch (err) {
    if (
      err &&
      typeof err === "object" &&
      "digest" in err &&
      (err as { digest?: string }).digest === "DYNAMIC_SERVER_USAGE"
    ) {
      throw err;
    }
    console.error("[listPublicPartners] connection error:", err);
    return { status: "error", partners: [] };
  }
}
