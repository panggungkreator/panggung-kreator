import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import KolaborasiPage from "@/app/(community)/kolaborasi/page";
import { listPublicPartners } from "@/lib/partners/public-partners";
import type { HomePartnerHighlight } from "@/lib/partners/partner-links";

vi.mock("@/lib/partners/public-partners", () => ({
  listPublicPartners: vi.fn(),
}));

async function renderKolaborasiPage(
  status: "ok" | "error",
  partners: HomePartnerHighlight[]
) {
  vi.mocked(listPublicPartners).mockResolvedValueOnce({ status, partners });
  return renderToStaticMarkup(await KolaborasiPage());
}

describe("KS-04 struktur halaman Kerja Sama, anchor, dan ketahanan kontak", () => {
  it("merender satu H1, anchor unik, tautan kontak terkonfirmasi, tanpa 300+ atau tautan /media-kit", async () => {
    const html = await renderKolaborasiPage("ok", []);

    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html.match(/id="bentuk-kerja-sama"/g)).toHaveLength(1);
    expect(html).not.toContain('id="kontak"');
    expect(html).not.toMatch(/300\+|PHOTO PLACEHOLDER|href="\/media-kit"/i);
    expect(html).not.toContain("mitra-terverifikasi");

    expect(html).toContain('href="#bentuk-kerja-sama"');
    expect(html).toContain("sharing-session.jpg");
    expect(html.match(/<h3\b/g)).toHaveLength(7);
    expect(html).toContain("Siapa yang kami jangkau?");
    expect(html).toContain("Program komunitas");
    expect(html).toContain("Mengapa bermitra?");
    expect(html.match(/data-active="true"/g)).toHaveLength(1);
    expect(html).not.toContain("<details");
    expect(html.match(/<dt>Bentuk kolaborasi<\/dt>/g)).toHaveLength(4);
    expect(html.match(/<dt>Untuk memulai<\/dt>/g)).toHaveLength(4);
    expect(html.match(/aria-current="location"/g)).toHaveLength(1);
    for (const id of ["mitra-venue", "mitra-institusi", "mitra-brand", "mitra-media-event"]) {
      expect(html).toContain(`href="#${id}"`);
      expect(html).toContain(`id="${id}"`);
    }
    expect(html).not.toContain("Tertarik bermitra?");
    expect(html).toContain("Hubungi tim");
    expect(html).toContain('href="https://wa.me/6287823239575"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("tetap menyediakan tautan kontak saat query CMS mitra gagal", async () => {
    const html = await renderKolaborasiPage("error", []);

    expect(html).toContain('href="https://wa.me/6287823239575"');
    expect(html).not.toContain("mitra-terverifikasi");
  });

  it("menampilkan logo dan tautan mitra terverifikasi dari CMS", async () => {
    const html = await renderKolaborasiPage("ok", [
      {
        id: "partner-1",
        name: "Kopi Panggung Bandung",
        type: "venue",
        logo_url: "https://cdn.example.test/kopi.png",
        description: "Venue pertemuan rutin komunitas.",
        website_url: "https://kopipanggung.example.test",
        instagram_url: null,
        is_featured: true,
      },
    ]);

    expect(html).toContain('id="mitra-terverifikasi"');
    expect(html).toContain("Kopi Panggung Bandung");
    expect(html).toContain('alt="Kopi Panggung Bandung"');
    expect(html).toContain('href="https://kopipanggung.example.test/"');
  });
});
