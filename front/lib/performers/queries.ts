import { createClient } from "@/lib/supabase/server";
import {
  isEligiblePerformerRow,
  mapPerformerCard,
  mapPerformerDetail,
  normalizeUsername,
  type PerformerCard,
  type PerformerDetail,
  type RawExperienceRow,
  type RawPerformerRow,
  type RawPortfolioRow,
} from "./public-profile";

/**
 * Proyeksi kolom publik eksplisit untuk direktori dan profil Performer.
 * Email, nomor WhatsApp, nama legal (full_name), tanggal lahir, alamat,
 * data afiliasi/referral, saldo komisi, jawaban onboarding, kredensial,
 * dan membership_tier tidak pernah diminta pada query publik.
 */
export const PUBLIC_PERFORMER_CARD_COLUMNS = [
  "username",
  "role",
  "stage_name",
  "city",
  "occupation",
  "avatar_url",
  "interests:member_interests(primary_interests)",
].join(", ");

export const PUBLIC_PERFORMER_DETAIL_COLUMNS = [
  "id",
  "username",
  "role",
  "stage_name",
  "city",
  "occupation",
  "description",
  "avatar_url",
  "portfolio_url",
  "social_media",
  "interests:member_interests(primary_interests)",
].join(", ");

export const PUBLIC_EXPERIENCE_COLUMNS = [
  "id",
  "role",
  "institution",
  "location",
  "start_date",
  "end_date",
  "is_current",
  "description",
  "sort_order",
].join(", ");

export const PUBLIC_PORTFOLIO_COLUMNS = [
  "id",
  "title",
  "description",
  "pillar",
  "item_type",
  "media_source",
  "media_url",
  "thumbnail_url",
  "is_featured",
  "is_public",
  "view_count",
  "sort_order",
  "created_at",
].join(", ");

export type PerformerQueryErrorCode = "query_failed" | "connection_failed";

export type PerformersListResult =
  | { status: "ok"; performers: PerformerCard[] }
  | { status: "error"; performers: PerformerCard[]; errorCode: PerformerQueryErrorCode };

export type PerformerDetailResult =
  | { status: "ok"; performer: PerformerDetail }
  | { status: "missing" }
  | { status: "error"; errorCode: PerformerQueryErrorCode };

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

const DIRECTORY_PAGE_SIZE = 500;
const MAX_DIRECTORY_PAGES = 20;

export async function listPerformers(
  injectedClient?: SupabaseServerClient
): Promise<PerformersListResult> {
  try {
    const supabase = injectedClient ?? (await createClient());
    const collectedRows: RawPerformerRow[] = [];

    for (let page = 0; page < MAX_DIRECTORY_PAGES; page += 1) {
      const from = page * DIRECTORY_PAGE_SIZE;
      const to = from + DIRECTORY_PAGE_SIZE - 1;

      const baseQuery = supabase
        .from("members")
        .select(PUBLIC_PERFORMER_CARD_COLUMNS)
        .eq("role", "member")
        .not("username", "is", null)
        .neq("username", "");

      const orderedQuery =
        typeof baseQuery.order === "function"
          ? baseQuery.order("stage_name", { ascending: true }).order("username", { ascending: true })
          : baseQuery;

      const pagedQuery =
        typeof orderedQuery.range === "function" ? orderedQuery.range(from, to) : orderedQuery;

      const { data, error } = await pagedQuery;

      if (error) {
        console.error("[listPerformers] query error:", error.message);
        return { status: "error", performers: [], errorCode: "query_failed" };
      }

      const batch = Array.isArray(data) ? (data as unknown as RawPerformerRow[]) : [];
      collectedRows.push(...batch);

      // Berhenti jika sumber tidak menyediakan range paging atau batch kurang dari ukuran halaman
      if (typeof orderedQuery.range !== "function" || batch.length < DIRECTORY_PAGE_SIZE) {
        break;
      }
    }

    const performers = collectedRows
      .map(mapPerformerCard)
      .filter((card): card is PerformerCard => card !== null);

    return { status: "ok", performers };
  } catch (err) {
    console.error("[listPerformers] connection error:", err);
    return { status: "error", performers: [], errorCode: "connection_failed" };
  }
}

export async function getPerformer(
  rawUsername: string,
  injectedClient?: SupabaseServerClient
): Promise<PerformerDetailResult> {
  const normalizedUsername = normalizeUsername(rawUsername);
  if (!normalizedUsername) {
    return { status: "missing" };
  }

  try {
    const supabase = injectedClient ?? (await createClient());

    const { data, error } = await supabase
      .from("members")
      .select(PUBLIC_PERFORMER_DETAIL_COLUMNS)
      .eq("role", "member")
      .not("username", "is", null)
      .neq("username", "")
      .eq("username", normalizedUsername)
      .maybeSingle();

    if (error) {
      console.error("[getPerformer] query error:", error.message);
      return { status: "error", errorCode: "query_failed" };
    }

    const row = (data as unknown as RawPerformerRow | null) ?? null;
    if (!row || !isEligiblePerformerRow(row)) {
      return { status: "missing" };
    }

    const memberId = typeof row.id === "string" && row.id.trim() ? row.id.trim() : null;
    if (!memberId) {
      const detailWithoutRelations = mapPerformerDetail(row, [], []);
      return detailWithoutRelations
        ? { status: "ok", performer: detailWithoutRelations }
        : { status: "missing" };
    }

    const [expRes, portRes] = await Promise.all([
      supabase
        .from("member_experiences")
        .select(PUBLIC_EXPERIENCE_COLUMNS)
        .eq("member_id", memberId)
        .order("sort_order", { ascending: true })
        .order("start_date", { ascending: false }),
      supabase
        .from("portfolio_items")
        .select(PUBLIC_PORTFOLIO_COLUMNS)
        .eq("member_id", memberId)
        .eq("is_public", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),
    ]);

    if (expRes.error) {
      console.error("[getPerformer] experiences error:", expRes.error.message);
    }
    if (portRes.error) {
      console.error("[getPerformer] portfolio error:", portRes.error.message);
    }

    const detail = mapPerformerDetail(
      row,
      expRes.error || !Array.isArray(expRes.data)
        ? []
        : (expRes.data as unknown as RawExperienceRow[]),
      portRes.error || !Array.isArray(portRes.data)
        ? []
        : (portRes.data as unknown as RawPortfolioRow[]),
      {
        experiencesError: Boolean(expRes.error),
        portfolioError: Boolean(portRes.error),
      }
    );

    if (!detail) {
      return { status: "missing" };
    }

    return { status: "ok", performer: detail };
  } catch (err) {
    console.error("[getPerformer] connection error:", err);
    return { status: "error", errorCode: "connection_failed" };
  }
}
