import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  listPublicPartners,
  mapPublicPartners,
  resolveSafePartnerHref,
  selectFeaturedPartner,
  type RawPartnerRow,
} from "../public-partners";
import { KolaborasiPartners } from "@/components/kolaborasi/KolaborasiPartners";

function createPartnersClient(config: {
  data?: RawPartnerRow[] | null;
  error?: { message: string } | null;
  throwErr?: boolean;
}) {
  return {
    from(table: string) {
      if (table !== "partners") {
        throw new Error(`Unexpected table: ${table}`);
      }
      return {
        select() {
          return {
            eq() {
              return {
                order() {
                  return {
                    order() {
                      return {
                        async limit() {
                          if (config.throwErr) {
                            throw new Error("ECONNREFUSED");
                          }
                          return {
                            data: config.data ?? [],
                            error: config.error ?? null,
                          };
                        },
                      };
                    },
                  };
                },
              };
            },
          };
        },
      };
    },
  };
}

describe("KS-03 loader mitra publik CMS dan tampilan logo aman", () => {
  it("menangani 0, 1, 8, dan batas 24 mitra, menghapus nama kosong, duplikat id, nonaktif, serta deskripsi dummy", () => {
    expect(mapPublicPartners([])).toEqual([]);

    const one = mapPublicPartners([
      {
        id: "p-1",
        name: "  Kopi Ruang Bandung  ",
        type: "venue",
        logo_url: "https://cdn.example.test/kopi.png",
        description: "Ruang diskusi komunitas yang mendukung sesi rutin.",
        website_url: "https://kopiruang.example.test",
        instagram_url: null,
        is_featured: true,
        is_active: true,
      },
    ]);
    expect(one).toHaveLength(1);
    expect(one[0].name).toBe("Kopi Ruang Bandung");
    expect(selectFeaturedPartner(one)?.id).toBe("p-1");

    const mixed: RawPartnerRow[] = [
      {
        id: "p-dup",
        name: "Mitra Utama",
        type: "brand",
        logo_url: "https://cdn.example.test/m1.png",
        description: "Kolaborasi kegiatan komunitas bersama.",
        website_url: "https://mitra.example.test",
        instagram_url: null,
        is_featured: true,
        is_active: true,
      },
      {
        id: "p-dup",
        name: "Duplikat Harus Diabaikan",
        type: "brand",
        logo_url: null,
        description: "Duplikat.",
        website_url: null,
        instagram_url: null,
        is_featured: false,
        is_active: true,
      },
      {
        id: "p-empty",
        name: "   ",
        type: "venue",
        logo_url: null,
        description: "Nama kosong.",
        is_active: true,
      },
      {
        id: "p-inactive",
        name: "Mitra Nonaktif",
        type: "venue",
        logo_url: null,
        description: "Tidak aktif.",
        is_active: false,
      },
      {
        id: "p-lorem",
        name: "Mitra Dummy",
        type: "brand",
        logo_url: null,
        description: "Lorem ipsum dolor sit amet dummy text",
        is_active: true,
      },
      ...Array.from({ length: 7 }, (_, i) => ({
        id: `p-extra-${i + 1}`,
        name: `Mitra Valid ${i + 1}`,
        type: "media",
        logo_url: null,
        description: "",
        is_active: true,
      })),
    ];

    const mappedEight = mapPublicPartners(mixed);
    expect(mappedEight).toHaveLength(8);
    expect(mappedEight.map((p) => p.id)).not.toContain("p-empty");
    expect(mappedEight.map((p) => p.id)).not.toContain("p-inactive");
    expect(mappedEight.map((p) => p.id)).not.toContain("p-lorem");

    const thirtyRows: RawPartnerRow[] = Array.from({ length: 30 }, (_, i) => ({
      id: `p-cap-${i + 1}`,
      name: `Mitra ${i + 1}`,
      type: "brand",
      logo_url: null,
      description: "",
      is_active: true,
    }));
    expect(mapPublicPartners(thirtyRows)).toHaveLength(24);
  });

  it("membersihkan URL situs/Instagram/logo tidak aman dan membedakan status ok vs error", async () => {
    expect(
      resolveSafePartnerHref({
        id: "p-xss",
        name: "XSS Test",
        type: "brand",
        logo_url: null,
        description: "",
        website_url: "javascript:alert(1)",
        instagram_url: "data:text/html,bad",
      })
    ).toBeNull();

    expect(
      resolveSafePartnerHref({
        id: "p-ig",
        name: "IG Handle",
        type: "brand",
        logo_url: null,
        description: "",
        website_url: null,
        instagram_url: "@mitrakreatif",
      })
    ).toBe("https://instagram.com/mitrakreatif");

    const okClient = createPartnersClient({
      data: [
        {
          id: "p-safe",
          name: "Studio Bandung",
          type: "venue",
          logo_url: "javascript:alert(1)",
          description: "Mendukung ruang latihan publik.",
          website_url: "javascript:alert(1)",
          instagram_url: "https://instagram.com/studiobandung",
          is_featured: false,
          is_active: true,
        },
      ],
    });
    const okRes = await listPublicPartners(okClient as never);
    expect(okRes.status).toBe("ok");
    expect(okRes.partners).toHaveLength(1);
    expect(okRes.partners[0].logo_url).toBeNull();
    expect(okRes.partners[0].website_url).toBeNull();
    expect(okRes.partners[0].instagram_url).toBe("https://instagram.com/studiobandung");

    const errClient = createPartnersClient({ error: { message: "permission denied" } });
    expect(await listPublicPartners(errClient as never)).toEqual({
      status: "error",
      partners: [],
    });

    const throwClient = createPartnersClient({ throwErr: true });
    expect(await listPublicPartners(throwClient as never)).toEqual({
      status: "error",
      partners: [],
    });
  });

  it("menghilangkan blok mitra saat kosong/error dan menampilkan nama terbaca saat logo gagal atau tautan tidak aman", () => {
    const emptyHtml = renderToStaticMarkup(
      createElement(KolaborasiPartners, { status: "ok", partners: [] })
    );
    expect(emptyHtml).toBe("");

    const errorHtml = renderToStaticMarkup(
      createElement(KolaborasiPartners, { status: "error", partners: [] })
    );
    expect(errorHtml).toBe("");

    const brokenLogoHtml = renderToStaticMarkup(
      createElement(KolaborasiPartners, {
        status: "ok",
        partners: [
          {
            id: "p-broken",
            name: "Kafe Tanpa Logo",
            type: "venue",
            logo_url: "https://cdn.example.test/broken.png",
            description: "",
            website_url: "javascript:alert(1)",
            instagram_url: null,
          },
          {
            id: "p-valid",
            name: "Ruang Bersama",
            type: "venue",
            logo_url: null,
            description: "",
            website_url: "https://ruangbersama.example.test",
            instagram_url: null,
          },
        ],
        initialFailedLogoIds: ["p-broken"],
      })
    );

    expect(brokenLogoHtml).toContain("Kafe Tanpa Logo");
    expect(brokenLogoHtml).not.toContain("<img");
    expect(brokenLogoHtml).not.toContain("javascript:");
    expect(brokenLogoHtml).toContain('href="https://ruangbersama.example.test/"');
    expect(brokenLogoHtml).toContain('rel="noopener noreferrer"');
  });
});
