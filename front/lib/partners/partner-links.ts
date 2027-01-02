export interface HomePartnerHighlight {
  id: string;
  name: string;
  type: string;
  logo_url: string | null;
  logo_dark_white?: boolean | null;
  description: string;
  website_url?: string | null;
  instagram_url?: string | null;
  is_featured?: boolean;
}

const PLACEHOLDER_VALUES = new Set(["-", "none", "null", "undefined", "n/a", "na"]);

function cleanString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || PLACEHOLDER_VALUES.has(trimmed.toLowerCase())) return null;
  return trimmed;
}

export function sanitizePartnerExternalUrl(
  raw: unknown,
  allowedHosts?: readonly string[]
): string | null {
  const trimmed = cleanString(raw);
  if (!trimmed || /\s/.test(trimmed)) return null;

  const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(trimmed);
  let candidate = trimmed;
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme !== "http" && scheme !== "https") return null;
  } else {
    if (trimmed.startsWith("//") || trimmed.startsWith("/")) return null;
    candidate = `https://${trimmed}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
  if (parsed.username || parsed.password) return null;

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || !hostname.includes(".") || hostname === "localhost") return null;

  if (allowedHosts && allowedHosts.length > 0) {
    const matches = allowedHosts.some(
      (host) => hostname === host || hostname.endsWith(`.${host}`)
    );
    if (!matches) return null;
  }

  return parsed.toString();
}

export function sanitizePartnerInstagramUrl(raw: unknown): string | null {
  const trimmed = cleanString(raw);
  if (!trimmed || /\s/.test(trimmed)) return null;

  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) || trimmed.includes("/")) {
    return sanitizePartnerExternalUrl(trimmed, ["instagram.com"]);
  }

  const handle = trimmed.replace(/^@+/, "");
  if (!/^[a-zA-Z0-9._]{1,30}$/.test(handle)) return null;
  return `https://instagram.com/${handle}`;
}

export function sanitizePartnerLogoUrl(raw: unknown): string | null {
  const trimmed = cleanString(raw);
  if (!trimmed || /\s/.test(trimmed)) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  return sanitizePartnerExternalUrl(trimmed);
}

export function resolveSafePartnerHref(partner: HomePartnerHighlight): string | null {
  const website = sanitizePartnerExternalUrl(partner.website_url);
  if (website) return website;
  return sanitizePartnerInstagramUrl(partner.instagram_url);
}
