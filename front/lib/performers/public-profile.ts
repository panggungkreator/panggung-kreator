import type { ItemType, MediaSource, Pillar, PrimaryInterest } from "@/lib/types/member";

export const TEAM_CONTACT_HREF = "/kolaborasi";

export const PRIMARY_INTEREST_OPTIONS: ReadonlyArray<{
  value: PrimaryInterest;
  label: string;
}> = [
  { value: "public_speaking", label: "Public Speaking" },
  { value: "mc_host", label: "MC / Host" },
  { value: "voice_over", label: "Voice Over" },
  { value: "content_creator", label: "Content Creator" },
  { value: "personal_branding", label: "Personal Branding" },
  { value: "live_host", label: "Live Host" },
] as const;

const PRIMARY_INTEREST_LABEL_MAP: Record<PrimaryInterest, string> = {
  public_speaking: "Public Speaking",
  mc_host: "MC / Host",
  voice_over: "Voice Over",
  content_creator: "Content Creator",
  personal_branding: "Personal Branding",
  live_host: "Live Host",
};

const VALID_PRIMARY_INTERESTS = new Set<string>(
  PRIMARY_INTEREST_OPTIONS.map((option) => option.value)
);

export const PILLAR_LABELS: Record<Pillar, string> = {
  public_speaking: "Public Speaking",
  content_creation: "Content Creation",
  personal_branding: "Personal Branding",
};

export const ITEM_TYPE_LABELS: Record<ItemType, string> = {
  video: "Video",
  image: "Foto",
  link: "Tautan",
  achievement: "Pencapaian",
};

export const MEDIA_SOURCE_LABELS: Record<MediaSource, string> = {
  youtube: "YouTube",
  instagram: "Instagram",
  tiktok: "TikTok",
  storage: "Unggahan",
  external: "Tautan Eksternal",
};

const VALID_PILLARS = new Set<string>(["public_speaking", "content_creation", "personal_branding"]);
const VALID_ITEM_TYPES = new Set<string>(["video", "image", "link", "achievement"]);
const VALID_MEDIA_SOURCES = new Set<string>(["youtube", "instagram", "tiktok", "storage", "external"]);

export type PerformerSocialPlatform =
  | "instagram"
  | "tiktok"
  | "twitter"
  | "youtube"
  | "linkedin"
  | "spotify";

export interface PerformerSocialLink {
  platform: PerformerSocialPlatform;
  label: string;
  href: string;
}

export interface PerformerPublicContact {
  kind: "team";
  label: string;
  href: string;
  description: string;
}

export interface PerformerExperienceItem {
  id: string;
  role: string;
  institution: string;
  location: string | null;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  description: string | null;
  sortOrder: number;
}

export interface PerformerPortfolioItem {
  id: string;
  title: string;
  description: string | null;
  pillar: Pillar;
  itemType: ItemType;
  mediaSource: MediaSource;
  mediaUrl: string | null;
  thumbnailUrl: string | null;
  isFeatured: boolean;
  viewCount: number;
  sortOrder: number;
}

export interface PerformerCard {
  username: string;
  displayName: string;
  city: string | null;
  occupation: string | null;
  avatarUrl: string | null;
  interests: PrimaryInterest[];
}

export interface PerformerDetail extends PerformerCard {
  bio: string | null;
  publicContact: PerformerPublicContact;
  socials: PerformerSocialLink[];
  portfolioUrl: string | null;
  experiences: PerformerExperienceItem[];
  portfolio: PerformerPortfolioItem[];
  experiencesError: boolean;
  portfolioError: boolean;
}

export interface RawInterestsRelation {
  primary_interests?: unknown;
  [key: string]: unknown;
}

export interface RawPerformerRow {
  id?: unknown;
  role?: unknown;
  username?: unknown;
  stage_name?: unknown;
  public_name?: unknown;
  city?: unknown;
  occupation?: unknown;
  description?: unknown;
  avatar_url?: unknown;
  portfolio_url?: unknown;
  social_media?: unknown;
  is_public?: unknown;
  is_visible?: unknown;
  interests?: RawInterestsRelation | RawInterestsRelation[] | null;
  [key: string]: unknown;
}

export interface RawExperienceRow {
  id?: unknown;
  role?: unknown;
  institution?: unknown;
  location?: unknown;
  start_date?: unknown;
  end_date?: unknown;
  is_current?: unknown;
  description?: unknown;
  sort_order?: unknown;
  [key: string]: unknown;
}

export interface RawPortfolioRow {
  id?: unknown;
  title?: unknown;
  description?: unknown;
  pillar?: unknown;
  item_type?: unknown;
  media_source?: unknown;
  media_url?: unknown;
  thumbnail_url?: unknown;
  is_featured?: unknown;
  is_public?: unknown;
  view_count?: unknown;
  sort_order?: unknown;
  created_at?: unknown;
  [key: string]: unknown;
}

const PLACEHOLDER_VALUES = new Set(["-", "none", "null", "undefined", "n/a", "na"]);
const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{0,63}$/;

export function getInterestLabel(interest: PrimaryInterest): string {
  return PRIMARY_INTEREST_LABEL_MAP[interest] ?? interest;
}

export function isCleanText(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return !PLACEHOLDER_VALUES.has(trimmed.toLowerCase());
}

export function cleanTextOrNull(value: unknown): string | null {
  if (!isCleanText(value)) return null;
  return value.trim();
}

export function normalizeUsername(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || !USERNAME_PATTERN.test(trimmed)) return null;
  return trimmed;
}

export function normalizeCity(raw: unknown): string | null {
  if (!isCleanText(raw)) return null;
  return raw.trim().replace(/\s+/g, " ");
}

export function normalizeOccupation(raw: unknown): string | null {
  if (!isCleanText(raw)) return null;
  const trimmed = raw.trim();
  if (trimmed.toLowerCase() === "other") return null;
  return trimmed.replace(/_/g, " ").replace(/\s+/g, " ");
}

export function sanitizePublicUrl(
  raw: unknown,
  allowedHosts?: readonly string[]
): string | null {
  if (!isCleanText(raw)) return null;
  const trimmed = raw.trim();
  if (/\s/.test(trimmed)) return null;

  // Tolak skema non-http(s) yang tertulis eksplisit sebelum menambahkan https://
  const explicitSchemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(trimmed);
  let candidate = trimmed;
  if (explicitSchemeMatch) {
    const scheme = explicitSchemeMatch[1].toLowerCase();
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
    const matchesAllowedHost = allowedHosts.some(
      (allowed) => hostname === allowed || hostname.endsWith(`.${allowed}`)
    );
    if (!matchesAllowedHost) return null;
  }

  return parsed.toString();
}

export function sanitizeImageUrl(raw: unknown): string | null {
  if (!isCleanText(raw)) return null;
  const trimmed = raw.trim();
  if (/\s/.test(trimmed)) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  return sanitizePublicUrl(trimmed);
}

function sanitizeHandleOrUrl(
  raw: unknown,
  options: {
    allowedHosts: readonly string[];
    handlePattern: RegExp;
    buildUrlFromHandle: (handle: string) => string;
    stripLeadingAt?: boolean;
  }
): string | null {
  if (!isCleanText(raw)) return null;
  const trimmed = raw.trim();
  if (/\s/.test(trimmed)) return null;

  // Jika memiliki skema eksplisit atau tampak seperti domain, validasi sebagai URL penuh
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) || trimmed.includes("/")) {
    return sanitizePublicUrl(trimmed, options.allowedHosts);
  }

  const normalizedHandle = options.stripLeadingAt ? trimmed.replace(/^@+/, "") : trimmed;
  if (!options.handlePattern.test(normalizedHandle)) return null;
  return sanitizePublicUrl(options.buildUrlFromHandle(normalizedHandle), options.allowedHosts);
}

export function sanitizeSocialLinks(
  rawSocialMedia: unknown,
  rawPortfolioUrl?: unknown
): { socials: PerformerSocialLink[]; portfolioUrl: string | null } {
  const portfolioUrl = sanitizePublicUrl(rawPortfolioUrl);
  const socialObj =
    rawSocialMedia && typeof rawSocialMedia === "object" && !Array.isArray(rawSocialMedia)
      ? (rawSocialMedia as Record<string, unknown>)
      : {};

  const socials: PerformerSocialLink[] = [];

  const instagram = sanitizeHandleOrUrl(socialObj.instagram, {
    allowedHosts: ["instagram.com"],
    handlePattern: /^[a-zA-Z0-9._]{1,30}$/,
    stripLeadingAt: true,
    buildUrlFromHandle: (h) => `https://instagram.com/${h}`,
  });
  if (instagram) socials.push({ platform: "instagram", label: "Instagram", href: instagram });

  const tiktok = sanitizeHandleOrUrl(socialObj.tiktok, {
    allowedHosts: ["tiktok.com"],
    handlePattern: /^[a-zA-Z0-9._]{1,30}$/,
    stripLeadingAt: true,
    buildUrlFromHandle: (h) => `https://tiktok.com/@${h}`,
  });
  if (tiktok) socials.push({ platform: "tiktok", label: "TikTok", href: tiktok });

  const twitter = sanitizeHandleOrUrl(socialObj.twitter, {
    allowedHosts: ["twitter.com", "x.com"],
    handlePattern: /^[a-zA-Z0-9_]{1,30}$/,
    stripLeadingAt: true,
    buildUrlFromHandle: (h) => `https://x.com/${h}`,
  });
  if (twitter) socials.push({ platform: "twitter", label: "X / Twitter", href: twitter });

  const youtube = sanitizeHandleOrUrl(socialObj.youtube, {
    allowedHosts: ["youtube.com", "youtu.be"],
    handlePattern: /^@[a-zA-Z0-9._-]{1,60}$/,
    stripLeadingAt: false,
    buildUrlFromHandle: (h) => `https://youtube.com/${h}`,
  });
  if (youtube) socials.push({ platform: "youtube", label: "YouTube", href: youtube });

  const rawLinkedin = cleanTextOrNull(socialObj.linkedin);
  let linkedin: string | null = null;
  if (rawLinkedin) {
    if (/^in\/[a-zA-Z0-9._%-]+$/.test(rawLinkedin)) {
      linkedin = sanitizePublicUrl(`https://linkedin.com/${rawLinkedin}`, ["linkedin.com"]);
    } else {
      linkedin = sanitizePublicUrl(rawLinkedin, ["linkedin.com"]);
    }
  }
  if (linkedin) socials.push({ platform: "linkedin", label: "LinkedIn", href: linkedin });

  const spotify = sanitizePublicUrl(socialObj.spotify, ["spotify.com"]);
  if (spotify) socials.push({ platform: "spotify", label: "Spotify", href: spotify });

  return { socials, portfolioUrl };
}

export function extractPrimaryInterests(rawInterests: unknown): PrimaryInterest[] {
  if (!rawInterests) return [];
  const entries = Array.isArray(rawInterests) ? rawInterests : [rawInterests];
  const collected: PrimaryInterest[] = [];
  const seen = new Set<PrimaryInterest>();

  for (const entry of entries) {
    if (!entry || typeof entry !== "object") continue;
    const rawList = (entry as RawInterestsRelation).primary_interests;
    if (!Array.isArray(rawList)) continue;
    for (const item of rawList) {
      if (typeof item === "string" && VALID_PRIMARY_INTERESTS.has(item)) {
        const typed = item as PrimaryInterest;
        if (!seen.has(typed)) {
          seen.add(typed);
          collected.push(typed);
        }
      }
    }
  }

  return collected;
}

export function resolvePublicDisplayName(
  row: Pick<RawPerformerRow, "stage_name" | "public_name">,
  username: string
): string {
  const stageName = cleanTextOrNull(row.stage_name);
  if (stageName) return stageName;

  const publicName = cleanTextOrNull(row.public_name);
  if (publicName) return publicName;

  return `@${username}`;
}

export function isEligiblePerformerRow(row: RawPerformerRow | null | undefined): boolean {
  if (!row || typeof row !== "object") return false;
  if (row.role !== "member") return false;
  if (row.is_public === false || row.is_visible === false) return false;
  return normalizeUsername(row.username) !== null;
}

export function mapPerformerCard(row: RawPerformerRow | null | undefined): PerformerCard | null {
  if (!isEligiblePerformerRow(row) || !row) return null;
  const username = normalizeUsername(row.username);
  if (!username) return null;

  return {
    username,
    displayName: resolvePublicDisplayName(row, username),
    city: normalizeCity(row.city),
    occupation: normalizeOccupation(row.occupation),
    avatarUrl: sanitizeImageUrl(row.avatar_url),
    interests: extractPrimaryInterests(row.interests),
  };
}

export function mapExperienceItem(row: RawExperienceRow | null | undefined): PerformerExperienceItem | null {
  if (!row || typeof row !== "object") return null;
  const id = cleanTextOrNull(row.id);
  const role = cleanTextOrNull(row.role);
  const institution = cleanTextOrNull(row.institution);
  const startDate = cleanTextOrNull(row.start_date);
  if (!id || !role || !institution || !startDate) return null;

  const sortOrder =
    typeof row.sort_order === "number" && Number.isFinite(row.sort_order) ? row.sort_order : 0;

  return {
    id,
    role,
    institution,
    location: cleanTextOrNull(row.location),
    startDate,
    endDate: cleanTextOrNull(row.end_date),
    isCurrent: row.is_current === true,
    description: cleanTextOrNull(row.description),
    sortOrder,
  };
}

export function mapPortfolioItem(row: RawPortfolioRow | null | undefined): PerformerPortfolioItem | null {
  if (!row || typeof row !== "object") return null;
  // Hanya karya publik yang boleh diproyeksikan ke tampilan atau data modal
  if (row.is_public !== true) return null;

  const id = cleanTextOrNull(row.id);
  const title = cleanTextOrNull(row.title);
  if (!id || !title) return null;

  const pillar: Pillar =
    typeof row.pillar === "string" && VALID_PILLARS.has(row.pillar)
      ? (row.pillar as Pillar)
      : "public_speaking";
  const itemType: ItemType =
    typeof row.item_type === "string" && VALID_ITEM_TYPES.has(row.item_type)
      ? (row.item_type as ItemType)
      : "link";
  const mediaSource: MediaSource =
    typeof row.media_source === "string" && VALID_MEDIA_SOURCES.has(row.media_source)
      ? (row.media_source as MediaSource)
      : "external";

  const rawViewCount = Number(row.view_count);
  const viewCount = Number.isFinite(rawViewCount) && rawViewCount > 0 ? Math.floor(rawViewCount) : 0;
  const sortOrder =
    typeof row.sort_order === "number" && Number.isFinite(row.sort_order) ? row.sort_order : 0;

  return {
    id,
    title,
    description: cleanTextOrNull(row.description),
    pillar,
    itemType,
    mediaSource,
    mediaUrl: sanitizePublicUrl(row.media_url),
    thumbnailUrl: sanitizeImageUrl(row.thumbnail_url),
    isFeatured: row.is_featured === true,
    viewCount,
    sortOrder,
  };
}

export function buildTeamPublicContact(displayName: string): PerformerPublicContact {
  return {
    kind: "team",
    label: "Hubungi lewat tim Panggung Kreator",
    href: TEAM_CONTACT_HREF,
    description: `Kontak langsung ${displayName} dijaga privat. Ajukan kebutuhan acara atau kolaborasi melalui tim Panggung Kreator.`,
  };
}

export function mapPerformerDetail(
  row: RawPerformerRow | null | undefined,
  rawExperiences: RawExperienceRow[] = [],
  rawPortfolio: RawPortfolioRow[] = [],
  options?: { experiencesError?: boolean; portfolioError?: boolean }
): PerformerDetail | null {
  const card = mapPerformerCard(row);
  if (!card || !row) return null;

  const { socials, portfolioUrl } = sanitizeSocialLinks(row.social_media, row.portfolio_url);
  const experiences = rawExperiences
    .map(mapExperienceItem)
    .filter((item): item is PerformerExperienceItem => item !== null);
  const portfolio = rawPortfolio
    .map(mapPortfolioItem)
    .filter((item): item is PerformerPortfolioItem => item !== null);

  return {
    ...card,
    bio: cleanTextOrNull(row.description),
    publicContact: buildTeamPublicContact(card.displayName),
    socials,
    portfolioUrl,
    experiences,
    portfolio,
    experiencesError: options?.experiencesError === true,
    portfolioError: options?.portfolioError === true,
  };
}
