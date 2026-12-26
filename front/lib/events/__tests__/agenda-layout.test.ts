import { describe, expect, it } from "vitest";
import {
  getTodayWibDateString,
  isRoutineCommunityEventType,
  resolveAgendaComposition,
} from "../agenda-layout";

describe("Fase 3 (UX-01) adaptive homepage agenda composition", () => {
  it("returns empty mode for 0 upcoming events", () => {
    const res = resolveAgendaComposition([]);
    expect(res.mode).toBe("empty");
    expect(res.items).toHaveLength(0);
    expect(res.hasMore).toBe(false);
  });

  it("returns single editorial spotlight for exactly 1 upcoming event", () => {
    const res = resolveAgendaComposition([{ id: "e1" }]);
    expect(res.mode).toBe("spotlight");
    expect(res.items).toHaveLength(1);
    expect(res.hasMore).toBe(false);
  });

  it("returns pair layout for exactly 2 upcoming events", () => {
    const res = resolveAgendaComposition([{ id: "e1" }, { id: "e2" }]);
    expect(res.mode).toBe("pair");
    expect(res.items).toHaveLength(2);
    expect(res.hasMore).toBe(false);
  });

  it("caps grid layout at 3 items and flags hasMore for 4+ upcoming events", () => {
    const res = resolveAgendaComposition([
      { id: "e1" },
      { id: "e2" },
      { id: "e3" },
      { id: "e4" },
    ]);
    expect(res.mode).toBe("grid");
    expect(res.items.map((x) => x.id)).toEqual(["e1", "e2", "e3"]);
    expect(res.hasMore).toBe(true);
    expect(res.totalCount).toBe(4);
  });

  it("resolves WIB day boundary accurately at 23:59 vs 00:00 WIB", () => {
    expect(getTodayWibDateString(new Date("2026-12-25T16:59:59.000Z"))).toBe(
      "2026-12-25"
    );
    expect(getTodayWibDateString(new Date("2026-12-25T17:00:00.000Z"))).toBe(
      "2026-12-26"
    );
  });

  it("verifies routine community event types against actual schema values", () => {
    expect(isRoutineCommunityEventType("open_mic")).toBe(true);
    expect(isRoutineCommunityEventType("sharing_session")).toBe(true);
    expect(isRoutineCommunityEventType("workshop")).toBe(false);
    expect(isRoutineCommunityEventType("content_class")).toBe(false);
    expect(isRoutineCommunityEventType("")).toBe(false);
  });
});
