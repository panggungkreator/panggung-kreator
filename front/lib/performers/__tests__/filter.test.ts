import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { PerformerCard } from "../public-profile";
import {
  buildDirectoryHref,
  buildPerformerDetailHref,
  filterPerformers,
  readDirectoryQuery,
} from "../filter";
import { DirectoryClient } from "@/app/(community)/talent/DirectoryClient";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
}));

const FIXTURE_ITEMS: PerformerCard[] = [
  {
    username: "panggung-a",
    displayName: "Alya Prameswari Panggung Panjang Sekali",
    city: "Bandung",
    occupation: "Master of Ceremony & Moderator",
    avatarUrl: "https://cdn.example.test/a.webp",
    interests: ["mc_host", "public_speaking", "personal_branding"],
  },
  {
    username: "panggung-b",
    displayName: "Bima Suara",
    city: "  Bandung  ",
    occupation: null, // profesi "other" sudah dinormalisasi jadi null di PF-01
    avatarUrl: null,
    interests: ["voice_over"],
  },
  {
    username: "panggung-c",
    displayName: "@panggung-c",
    city: "Cimahi",
    occupation: "other", // jaga-jaga jika masukan mentah membawa "other"
    avatarUrl: null,
    interests: ["mc_host"],
  },
];

describe("PF-02 pencarian direktori Performer", () => {
  it.each([
    ["  BANDUNG ", ["panggung-a", "panggung-b"]],
    ["mc  bandung", ["panggung-a"]],
    ["PRAMESWARI PANJANG", ["panggung-a"]],
    ["@panggung-b", ["panggung-b"]],
    ["cimahi", ["panggung-c"]],
    ["moderator", ["panggung-a"]],
    ["personal branding", ["panggung-a"]],
    ["other", []],
    ["   ", ["panggung-a", "panggung-b", "panggung-c"]],
  ] as const)("mencari %s", (query, expected) => {
    expect(filterPerformers(FIXTURE_ITEMS, query).map(item => item.username)).toEqual(expected);
  });

  it("hanya membawa q ke detail dan kembali ke direktori", () => {
    expect(readDirectoryQuery({ city: "Bandung", interest: "mc_host" })).toBe("");
    const q = readDirectoryQuery({ q: [" MC   & Host ", "lain"] });
    expect(q).toBe("MC & Host");
    expect(buildDirectoryHref(" ")).toBe("/talent");
    expect(buildDirectoryHref(q)).toBe("/talent?q=MC+%26+Host");
    expect(buildPerformerDetailHref("a/b", q)).toBe("/talent/a%2Fb?q=MC+%26+Host");
    expect(readDirectoryQuery(new URLSearchParams("q=MC+%26+Host&city=Solo"))).toBe(q);
  });

  it("merender state kosong, hasil tak cocok, galat, serta 1 dan 7 kartu dengan maksimal 2 minat + sisa", () => {
    const emptyHtml = renderToStaticMarkup(
      createElement(DirectoryClient, {
        status: "ok",
        performers: [],
        initialQuery: "",
      })
    );
    expect(emptyHtml).toContain("Belum ada Performer yang ditampilkan");
    expect(emptyHtml).not.toContain("Direktori belum dapat dimuat");

    const noMatchHtml = renderToStaticMarkup(
      createElement(DirectoryClient, {
        status: "ok",
        performers: FIXTURE_ITEMS,
        initialQuery: "tidak-mungkin-ada",
      })
    );
    expect(noMatchHtml).toContain("Tidak ada hasil yang cocok");
    expect(noMatchHtml).toContain("Tampilkan semua Performer");

    const errorHtml = renderToStaticMarkup(
      createElement(DirectoryClient, {
        status: "error",
        performers: [],
        initialQuery: "",
      })
    );
    expect(errorHtml).toContain("Direktori belum dapat dimuat");
    expect(errorHtml).toContain("Coba lagi");

    const oneHtml = renderToStaticMarkup(
      createElement(DirectoryClient, {
        status: "ok",
        performers: [FIXTURE_ITEMS[0]],
        initialQuery: "",
      })
    );
    expect(oneHtml.match(/type="search"/g)).toHaveLength(1);
    expect(oneHtml).not.toContain("<select");
    expect(oneHtml).toContain("Alya Prameswari Panggung Panjang Sekali");
    expect(oneHtml).toContain("MC / Host");
    expect(oneHtml).toContain("Public Speaking");
    expect(oneHtml).toContain("+1");
    expect(oneHtml).not.toContain(">Pro<");
    expect(oneHtml).toContain('aria-live="polite"');

    const sevenItems: PerformerCard[] = Array.from({ length: 7 }, (_, i) => ({
      username: `performer-${i + 1}`,
      displayName: `Performer ${i + 1}`,
      city: i % 2 === 0 ? "Bandung" : "Cimahi",
      occupation: "Pembicara",
      avatarUrl: null,
      interests: ["public_speaking"],
    }));
    const sevenHtml = renderToStaticMarkup(
      createElement(DirectoryClient, {
        status: "ok",
        performers: sevenItems,
        initialQuery: "",
      })
    );
    expect(sevenHtml.match(/data-performer-card=/g)).toHaveLength(7);
  });
});
