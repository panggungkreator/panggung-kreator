import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  mapPortfolioItem,
  type PerformerPortfolioItem,
  type RawPortfolioRow,
} from "../public-profile";
import {
  PortfolioClient,
  createPortfolioViewTracker,
  resolvePortfolioPresentation,
} from "@/app/(community)/talent/[username]/PortfolioClient";

const RAW_PORTFOLIO_FIXTURES: RawPortfolioRow[] = [
  {
    id: "item-img-thumb",
    title: "Foto Panggung Utama",
    description: "Dokumentasi panggung pembukaan.",
    pillar: "public_speaking",
    item_type: "image",
    media_source: "storage",
    media_url: "https://cdn.example.test/full-stage.webp",
    thumbnail_url: "https://cdn.example.test/thumb-stage.webp",
    is_featured: false,
    is_public: true,
    view_count: 5,
    sort_order: 0,
  },
  {
    id: "item-private",
    title: "Karya Privat Jangan Tampil",
    description: "Konten internal rahasia.",
    pillar: "content_creation",
    item_type: "video",
    media_source: "youtube",
    media_url: "https://youtube.com/watch?v=private123",
    thumbnail_url: "https://cdn.example.test/private.webp",
    is_featured: true,
    is_public: false,
    view_count: 99,
    sort_order: 1,
  },
  {
    id: "item-img-no-thumb",
    title: "Foto Tanpa Thumbnail",
    description: null,
    pillar: "personal_branding",
    item_type: "image",
    media_source: "storage",
    media_url: "https://cdn.example.test/only-media.webp",
    thumbnail_url: null,
    is_featured: true,
    is_public: true,
    view_count: 2,
    sort_order: 2,
  },
  {
    id: "item-video",
    title: "Rekaman MC Konferensi",
    description: "Cuplikan sesi pembukaan.",
    pillar: "public_speaking",
    item_type: "video",
    media_source: "youtube",
    media_url: "https://youtube.com/watch?v=public456",
    thumbnail_url: null,
    is_featured: false,
    is_public: true,
    view_count: 10,
    sort_order: 3,
  },
  {
    id: "item-link-bad",
    title: "Tautan Berbahaya",
    description: "Harus dibersihkan protokolnya.",
    pillar: "content_creation",
    item_type: "link",
    media_source: "external",
    media_url: "javascript:alert('xss')",
    thumbnail_url: "javascript:alert('img')",
    is_featured: false,
    is_public: true,
    view_count: 1,
    sort_order: 4,
  },
  {
    id: "item-achievement",
    title: "Juara 1 Lomba Pidato Bandung",
    description: "Diselenggarakan oleh komunitas lokal.",
    pillar: "public_speaking",
    item_type: "achievement",
    media_source: "external",
    media_url: null,
    thumbnail_url: null,
    is_featured: false,
    is_public: true,
    view_count: 0,
    sort_order: 5,
  },
];

function getMappedPublicItems(): PerformerPortfolioItem[] {
  return RAW_PORTFOLIO_FIXTURES.map(mapPortfolioItem).filter(
    (item): item is PerformerPortfolioItem => item !== null
  );
}

describe("PF-04 karya publik, pratinjau modal, dan pelacakan tayangan", () => {
  it("hanya menyertakan karya is_public=true, menjaga urutan stabil tanpa reorder karena featured, dan memblokir URL berbahaya", () => {
    const items = getMappedPublicItems();
    expect(items.map((item) => item.id)).toEqual([
      "item-img-thumb",
      "item-img-no-thumb",
      "item-video",
      "item-link-bad",
      "item-achievement",
    ]);

    const badLink = items.find((i) => i.id === "item-link-bad")!;
    expect(badLink.mediaUrl).toBeNull();
    expect(badLink.thumbnailUrl).toBeNull();

    const imgWithThumb = resolvePortfolioPresentation(items[0]);
    expect(imgWithThumb.canPreviewImage).toBe(true);
    expect(imgWithThumb.previewImageUrl).toBe("https://cdn.example.test/full-stage.webp");

    const imgWithoutThumb = resolvePortfolioPresentation(items[1]);
    expect(imgWithoutThumb.canPreviewImage).toBe(true);
    expect(imgWithoutThumb.previewImageUrl).toBe("https://cdn.example.test/only-media.webp");

    const videoPres = resolvePortfolioPresentation(items[2]);
    expect(videoPres.canPreviewImage).toBe(false);
    expect(videoPres.externalHref).toBe("https://youtube.com/watch?v=public456");

    const badLinkPres = resolvePortfolioPresentation(badLink);
    expect(badLinkPres.externalHref).toBeNull();
    expect(badLinkPres.canPreviewImage).toBe(false);

    const achPres = resolvePortfolioPresentation(items[4]);
    expect(achPres.isTextOnlyAchievement).toBe(true);
    expect(achPres.externalHref).toBeNull();
  });

  it("merender karya publik tanpa iframe otomatis, tanpa karya privat, dan tetap menampilkan pencapaian teks", () => {
    const items = getMappedPublicItems();
    const html = renderToStaticMarkup(
      createElement(PortfolioClient, {
        items,
        hasError: false,
      })
    );

    expect(html).not.toContain("Karya Privat Jangan Tampil");
    expect(html).not.toContain("private123");
    expect(html).not.toContain("<iframe");
    expect(html).not.toContain("javascript:");
    expect(html).toContain("Foto Panggung Utama");
    expect(html).toContain("Foto Tanpa Thumbnail");
    expect(html).toContain("Rekaman MC Konferensi");
    expect(html).toContain("https://youtube.com/watch?v=public456");
    expect(html).toContain("Juara 1 Lomba Pidato Bandung");
    expect(html).toContain("Tautan belum tersedia");

    // Urutan stabil: item-img-thumb muncul sebelum item-img-no-thumb walau item kedua isFeatured=true
    expect(html.indexOf("Foto Panggung Utama")).toBeLessThan(html.indexOf("Foto Tanpa Thumbnail"));

    const emptyHtml = renderToStaticMarkup(
      createElement(PortfolioClient, { items: [], hasError: false })
    );
    expect(emptyHtml).toContain("Belum ada karya publik");
    expect(emptyHtml).not.toContain("belum dapat dimuat");

    const errorHtml = renderToStaticMarkup(
      createElement(PortfolioClient, { items: [], hasError: true })
    );
    expect(errorHtml).toContain("belum dapat dimuat");
    expect(errorHtml).not.toContain("Belum ada karya publik");
  });

  it("memanggil POST /api/portfolio/{id}/view maksimal sekali per aksi valid dan tidak menaikkan hitungan saat gagal", async () => {
    const okFetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success: true, view_count: 11 }),
    })) as unknown as typeof fetch;

    const tracker = createPortfolioViewTracker(okFetch);
    const [r1, r2] = await Promise.all([tracker.track("item-video"), tracker.track("item-video")]);
    // Panggilan ganda bersamaan pada aksi yang sama hanya mengirim 1 request
    expect(okFetch).toHaveBeenCalledTimes(1);
    expect(okFetch).toHaveBeenCalledWith("/api/portfolio/item-video/view", {
      method: "POST",
      keepalive: true,
    });
    expect(r1).toEqual({ ok: true, viewCount: 11 });
    expect(r2).toEqual({ ok: false, viewCount: null, skipped: true });

    // Kegagalan HTTP tidak melempar error dan tidak mengembalikan hitungan baru
    const failStatusFetch = vi.fn(async () => ({
      ok: false,
      status: 500,
      json: async () => ({ error: "server error" }),
    })) as unknown as typeof fetch;

    const failTracker = createPortfolioViewTracker(failStatusFetch);
    const failRes = await failTracker.track("item-video");
    expect(failRes).toEqual({ ok: false, viewCount: null });

    // Kegagalan jaringan tidak memblokir atau melempar error
    const networkErrFetch = vi.fn(async () => {
      throw new Error("Network down");
    }) as unknown as typeof fetch;

    const netTracker = createPortfolioViewTracker(networkErrFetch);
    const netRes = await netTracker.track("item-video");
    expect(netRes).toEqual({ ok: false, viewCount: null });
  });
});
