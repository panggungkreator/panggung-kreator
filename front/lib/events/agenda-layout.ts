export type AgendaCompositionMode = "empty" | "spotlight" | "pair" | "grid";

export interface AgendaCompositionResult<T> {
  mode: AgendaCompositionMode;
  items: T[];
  hasMore: boolean;
  totalCount: number;
}

export const ROUTINE_COMMUNITY_EVENT_TYPES = new Set([
  "open_mic",
  "sharing_session",
  "networking",
  "speech_practice",
  "mc_practice",
  "voice_over",
  "mentoring",
  "level_up",
]);

export function isRoutineCommunityEventType(
  eventType?: string | null
): boolean {
  if (!eventType) return false;
  return ROUTINE_COMMUNITY_EVENT_TYPES.has(eventType.trim().toLowerCase());
}

/**
 * UX-01: Komposisi blok Agenda Terdekat mengikuti jumlah agenda terbit mendatang:
 * - 0 → empty (tampilkan kegiatan rutin berikutnya bila ada, atau empty state tanpa blok penjualan palsu)
 * - 1 → spotlight (1 sorotan editorial penuh tanpa carousel)
 * - 2 → pair (2 baris agenda berurutan menurut waktu)
 * - 3+ → grid/list maksimal 3 agenda terdekat + tautan semua agenda
 */
export function getTodayWibDateString(now: Date = new Date()): string {
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 10);
}

export function resolveAgendaComposition<T>(
  upcomingEvents: T[]
): AgendaCompositionResult<T> {
  const totalCount = upcomingEvents.length;
  if (totalCount === 0) {
    return { mode: "empty", items: [], hasMore: false, totalCount: 0 };
  }
  if (totalCount === 1) {
    return {
      mode: "spotlight",
      items: [upcomingEvents[0]],
      hasMore: false,
      totalCount: 1,
    };
  }
  if (totalCount === 2) {
    return {
      mode: "pair",
      items: upcomingEvents.slice(0, 2),
      hasMore: false,
      totalCount: 2,
    };
  }
  return {
    mode: "grid",
    items: upcomingEvents.slice(0, 3),
    hasMore: totalCount > 3,
    totalCount,
  };
}
