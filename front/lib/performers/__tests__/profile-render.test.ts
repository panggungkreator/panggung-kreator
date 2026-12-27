import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { buildTeamPublicContact, type PerformerDetail } from "../public-profile";
import { ProfileHeader } from "@/app/(community)/talent/[username]/ProfileHeader";
import { ExperienceList, formatExperiencePeriod } from "@/app/(community)/talent/[username]/ExperienceList";

function makeDetail(overrides: Partial<PerformerDetail> = {}): PerformerDetail {
  return {
    username: "panggung-a",
    displayName: "Alya Panggung",
    city: "Bandung",
    occupation: "MC & Moderator",
    avatarUrl: "https://cdn.example.test/alya.webp",
    interests: ["mc_host", "public_speaking"],
    bio: "Pembawa acara formal dan kasual.\nBerpengalaman memandu diskusi publik di Bandung.",
    publicContact: buildTeamPublicContact("Alya Panggung"),
    socials: [
      { platform: "instagram", label: "Instagram", href: "https://instagram.com/alya.stage" },
      { platform: "youtube", label: "YouTube", href: "https://youtube.com/@alyastage" },
    ],
    portfolioUrl: "https://alya.example.test/portfolio-sangat-panjang-sekali-untuk-uji-wrap",
    experiences: [
      {
        id: "exp-1",
        role: "MC Utama",
        institution:
          "Forum Komunikasi Kreatif dan Kolaborasi Pendidikan Tinggi Jawa Barat Bandung",
        location: "Bandung",
        startDate: "2025-03-01",
        endDate: null,
        isCurrent: true,
        description: "Memandu rangkaian acara puncak untuk 400 peserta.",
        sortOrder: 0,
      },
      {
        id: "exp-2",
        role: "Moderator Talkshow",
        institution: "Ruang Karya Cimahi",
        location: null,
        startDate: "2024-01-10",
        endDate: "2024-11-20",
        isCurrent: false,
        description: null,
        sortOrder: 1,
      },
    ],
    portfolio: [],
    experiencesError: false,
    portfolioError: false,
    ...overrides,
  };
}

describe("PF-03 render profil dan pengalaman performer", () => {
  it("merender profil minimal hanya username tanpa undefined, label kosong, dua blok kontak, atau gambar rekaan", () => {
    const minimal = makeDetail({
      username: "hanya-user",
      displayName: "@hanya-user",
      city: null,
      occupation: null,
      avatarUrl: null,
      interests: [],
      bio: null,
      socials: [],
      portfolioUrl: null,
      experiences: [],
    });

    const html = renderToStaticMarkup(
      createElement(ProfileHeader, {
        performer: minimal,
        backHref: "/talent",
      })
    );

    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain("@hanya-user");
    expect(html).not.toContain("undefined");
    expect(html).not.toContain("null");
    expect(html).not.toContain("<img");
    expect(html.match(/data-contact-block="true"/g)).toHaveLength(1);
    expect(html).toContain('href="/kolaborasi"');
    expect(html).not.toContain("Booking sekarang");
  });

  it("merender sosial parsial, portfolio_url, bio multibaris, dan atribut rel aman", () => {
    const detail = makeDetail();
    const html = renderToStaticMarkup(
      createElement(ProfileHeader, {
        performer: detail,
        backHref: "/talent?q=MC+Bandung",
      })
    );

    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html.match(/data-contact-block="true"/g)).toHaveLength(1);
    expect(html).toContain('href="/talent?q=MC+Bandung"');
    expect(html).toContain("Alya Panggung");
    expect(html).toContain("Pembawa acara formal dan kasual.");
    expect(html).toContain("Berpengalaman memandu diskusi publik di Bandung.");
    expect(html).toContain("https://instagram.com/alya.stage");
    expect(html).toContain("https://youtube.com/@alyastage");
    expect(html).toContain("https://alya.example.test/portfolio-sangat-panjang-sekali-untuk-uji-wrap");
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).not.toContain("TikTok");
    expect(html).not.toContain("Spotify");
    expect(html).not.toContain("undefined");
  });

  it("menampilkan fallback aman saat foto gagal dimuat (404)", () => {
    const detail = makeDetail({ avatarUrl: "https://cdn.example.test/404.webp" });
    const html = renderToStaticMarkup(
      createElement(ProfileHeader, {
        performer: detail,
        backHref: "/talent",
        initialImageFailed: true,
      })
    );

    expect(html).not.toContain("<img");
    expect(html).toContain("Alya Panggung");
    expect(html).not.toContain("undefined");
  });

  it("merender pengalaman aktif dengan Sekarang, institusi panjang, serta membedakan kosong vs gagal dimuat", () => {
    expect(formatExperiencePeriod("2025-03-01", null, true)).toContain("Sekarang");
    expect(formatExperiencePeriod("2024-01-10", "2024-11-20", false)).toContain("2024");
    expect(formatExperiencePeriod("2023", null, false)).toBe("2023");

    const detail = makeDetail();
    const listHtml = renderToStaticMarkup(
      createElement(ExperienceList, {
        experiences: detail.experiences,
        hasError: false,
      })
    );

    expect(listHtml).toContain("MC Utama");
    expect(listHtml).toContain(
      "Forum Komunikasi Kreatif dan Kolaborasi Pendidikan Tinggi Jawa Barat Bandung"
    );
    expect(listHtml).toContain("Sekarang");
    expect(listHtml).toContain("Moderator Talkshow");
    expect(listHtml).not.toContain("undefined");

    const emptyHtml = renderToStaticMarkup(
      createElement(ExperienceList, { experiences: [], hasError: false })
    );
    expect(emptyHtml).toContain("Belum ada pengalaman");
    expect(emptyHtml).not.toContain("belum dapat dimuat");

    const errorHtml = renderToStaticMarkup(
      createElement(ExperienceList, { experiences: [], hasError: true })
    );
    expect(errorHtml).toContain("belum dapat dimuat");
    expect(errorHtml).not.toContain("Belum ada pengalaman");
  });
});
