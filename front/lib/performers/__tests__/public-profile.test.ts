import { describe, expect, it } from "vitest";
import {
  extractPrimaryInterests,
  mapPerformerCard,
  mapPerformerDetail,
  normalizeUsername,
  sanitizeSocialLinks,
  TEAM_CONTACT_HREF,
  type RawPerformerRow,
} from "../public-profile";
import {
  getPerformer,
  listPerformers,
  PUBLIC_EXPERIENCE_COLUMNS,
  PUBLIC_PERFORMER_CARD_COLUMNS,
  PUBLIC_PERFORMER_DETAIL_COLUMNS,
  PUBLIC_PORTFOLIO_COLUMNS,
} from "../queries";

function makeSyntheticRows(): RawPerformerRow[] {
  return [
    {
      id: "uuid-a",
      role: "member",
      username: "panggung-a",
      full_name: "Legal Rahasia A",
      stage_name: "  Alya Panggung  ",
      city: "Bandung",
      occupation: "mc_host",
      description: "Pembawa acara formal dan kasual.\nBerpengalaman di Bandung.",
      avatar_url: "https://cdn.example.test/alya.webp",
      portfolio_url: "https://alya.example.test/work",
      email: "private@example.test",
      whatsapp_number: "0812-0000-0001",
      birth_date: "1998-05-01",
      address: "Jl. Rahasia No. 1 Bandung",
      affiliate_code: "PK-ALYA-1234",
      referred_by: "uuid-ref",
      commission_balance: 500000,
      membership_tier: "priority",
      qr_token: "secret-qr-token",
      social_media: {
        instagram: "@alya.stage",
        tiktok: "alya_mc",
        twitter: "@alyastage",
        youtube: "https://youtube.com/@alyastage",
        linkedin: "https://linkedin.com/in/alya-stage",
        spotify: "https://open.spotify.com/show/12345",
      },
      interests: {
        primary_interests: ["mc_host", "public_speaking", "invalid_value" as never],
        ai_analysis: "Rahasia onboarding AI",
        nervous_trigger: "Rahasia panggung",
      },
    },
    {
      id: "uuid-b",
      role: "member",
      username: "panggung-b",
      full_name: "Legal Rahasia B",
      stage_name: "Bima Suara",
      city: "Bandung",
      occupation: "other",
      description: null,
      avatar_url: null,
      portfolio_url: "javascript:alert(1)",
      email: "bima-private@example.test",
      whatsapp_number: "0812-0000-0002",
      membership_tier: "membership",
      social_media: {
        instagram: "-",
        tiktok: "javascript:alert(1)",
        youtube: "https://evil.example.test/phish",
        linkedin: "none",
        twitter: "   ",
        spotify: "ftp://spotify.com/bad",
      },
      interests: [
        {
          primary_interests: ["voice_over"],
        },
      ],
    },
    {
      id: "uuid-c",
      role: "member",
      username: "panggung-c",
      full_name: "Legal Rahasia C",
      stage_name: "   ",
      city: "Cimahi",
      occupation: "Pembicara Publik",
      description: null,
      avatar_url: null,
      portfolio_url: null,
      email: "cimahi-private@example.test",
      membership_tier: "free",
      social_media: null,
      interests: { primary_interests: ["mc_host"] },
    },
    {
      id: "uuid-empty-user",
      role: "member",
      username: "   ",
      full_name: "Tanpa Username",
      stage_name: "Tanpa Username",
      city: "Bandung",
      occupation: "Host",
      email: "private@example.test",
      interests: { primary_interests: ["mc_host"] },
    },
    {
      id: "uuid-null-user",
      role: "member",
      username: null,
      full_name: "Null Username",
      stage_name: "Null Username",
      city: "Bandung",
      occupation: "Host",
      email: "private@example.test",
      interests: null,
    },
    {
      id: "uuid-admin",
      role: "admin",
      username: "pengurus-rahasia",
      full_name: "Pengurus Rahasia",
      stage_name: "Pengurus",
      city: "Bandung",
      occupation: "Admin",
      email: "admin-private@example.test",
      interests: { primary_interests: ["public_speaking"] },
    },
    {
      id: "uuid-hidden",
      role: "member",
      username: "hidden-profile",
      full_name: "Tersembunyi",
      stage_name: "Tersembunyi",
      is_public: false,
      city: "Bandung",
      occupation: "Host",
      email: "hidden@example.test",
      interests: { primary_interests: ["mc_host"] },
    },
  ];
}

interface MockQueryConfig {
  members?: { data: unknown; error: { message: string } | null };
  memberByUsername?: { data: unknown; error: { message: string } | null };
  experiences?: { data: unknown; error: { message: string } | null };
  portfolio?: { data: unknown; error: { message: string } | null };
  throwOnMembers?: boolean;
  onSelect?: (table: string, columns: string) => void;
}

function createMockSupabase(config: MockQueryConfig) {
  return {
    from(table: string) {
      let selectedColumns = "";
      let queriedUsername: string | null = null;
      let roleFilter: string | null = null;
      let publicOnlyPortfolio = false;

      const builder: Record<string, unknown> = {
        select(columns: string) {
          selectedColumns = columns;
          config.onSelect?.(table, columns);
          return builder;
        },
        eq(col: string, val: unknown) {
          if (col === "role" && typeof val === "string") roleFilter = val;
          if (col === "username" && typeof val === "string") queriedUsername = val;
          if (table === "portfolio_items" && col === "is_public" && val === true) {
            publicOnlyPortfolio = true;
          }
          return builder;
        },
        not() {
          return builder;
        },
        neq() {
          return builder;
        },
        order() {
          return builder;
        },
        async maybeSingle() {
          if (config.throwOnMembers && table === "members") {
            throw new Error("ECONNREFUSED");
          }
          if (config.memberByUsername) {
            return config.memberByUsername;
          }
          const rows = Array.isArray(config.members?.data)
            ? (config.members.data as RawPerformerRow[])
            : [];
          const found = rows.find((r) => {
            if (roleFilter && r.role !== roleFilter) return false;
            const rowUsername = typeof r.username === "string" ? r.username.trim().toLowerCase() : "";
            return rowUsername === queriedUsername;
          });
          return { data: found ?? null, error: config.members?.error ?? null };
        },
        then(
          onFulfilled: (value: { data: unknown; error: { message: string } | null }) => unknown,
          onRejected?: (reason: unknown) => unknown
        ) {
          const resolve = async () => {
            if (config.throwOnMembers && table === "members") {
              throw new Error("ECONNREFUSED");
            }
            if (table === "members") {
              if (config.members?.error) {
                return { data: null, error: config.members.error };
              }
              const rows = Array.isArray(config.members?.data)
                ? (config.members.data as RawPerformerRow[])
                : [];
              const filtered = roleFilter ? rows.filter((r) => r.role === roleFilter) : rows;
              return { data: filtered, error: null };
            }
            if (table === "member_experiences") {
              return config.experiences ?? { data: [], error: null };
            }
            if (table === "portfolio_items") {
              const res = config.portfolio ?? { data: [], error: null };
              if (publicOnlyPortfolio && Array.isArray(res.data)) {
                return {
                  data: res.data.filter((item: { is_public?: boolean }) => item.is_public === true),
                  error: res.error,
                };
              }
              return res;
            }
            void selectedColumns;
            return { data: [], error: null };
          };
          return resolve().then(onFulfilled, onRejected);
        },
      };

      return builder;
    },
  };
}

describe("PF-01 kontrak publik dan batas data performer", () => {
  it("menolak username kosong, hanya spasi, role nonmember, dan profil tidak terlihat", () => {
    expect(normalizeUsername("")).toBeNull();
    expect(normalizeUsername("   ")).toBeNull();
    expect(normalizeUsername(null)).toBeNull();
    expect(normalizeUsername("has space")).toBeNull();
    expect(normalizeUsername("../etc/passwd")).toBeNull();
    expect(normalizeUsername("  Panggung-A  ")).toBe("panggung-a");

    const rows = makeSyntheticRows();
    const mapped = rows.map(mapPerformerCard).filter(Boolean);
    expect(mapped.map((c) => c!.username)).toEqual(["panggung-a", "panggung-b", "panggung-c"]);
  });

  it("menghapus email pribadi, WA, nama legal, alamat, referral, saldo, onboarding, dan tier dari PerformerCard", () => {
    const [rowA, , rowC] = makeSyntheticRows();
    const cardA = mapPerformerCard(rowA);
    expect(cardA).not.toBeNull();
    expect(cardA).toEqual({
      username: "panggung-a",
      displayName: "Alya Panggung",
      city: "Bandung",
      occupation: "mc host",
      avatarUrl: "https://cdn.example.test/alya.webp",
      interests: ["mc_host", "public_speaking"],
    });

    const serialized = JSON.stringify(cardA);
    expect(serialized).not.toContain("private@example.test");
    expect(serialized).not.toContain("0812-0000-0001");
    expect(serialized).not.toContain("Legal Rahasia A");
    expect(serialized).not.toContain("Jl. Rahasia");
    expect(serialized).not.toContain("1998-05-01");
    expect(serialized).not.toContain("PK-ALYA-1234");
    expect(serialized).not.toContain("500000");
    expect(serialized).not.toContain("priority");
    expect(serialized).not.toContain("secret-qr-token");
    expect(serialized).not.toContain("Rahasia onboarding");
    expect(serialized).not.toContain("uuid-a");

    // Fallback ke @username saat stage_name kosong, tanpa membocorkan full_name
    const cardC = mapPerformerCard(rowC);
    expect(cardC?.displayName).toBe("@panggung-c");
    expect(JSON.stringify(cardC)).not.toContain("Legal Rahasia C");
  });

  it("menangani relasi interest berbentuk satu objek maupun array", () => {
    expect(extractPrimaryInterests({ primary_interests: ["mc_host", "mc_host"] })).toEqual([
      "mc_host",
    ]);
    expect(extractPrimaryInterests([{ primary_interests: ["voice_over", "live_host"] }])).toEqual([
      "voice_over",
      "live_host",
    ]);
    expect(extractPrimaryInterests(null)).toEqual([]);
  });

  it("memvalidasi tautan sosial dan menolak skema berbahaya atau host palsu", () => {
    const [rowA, rowB] = makeSyntheticRows();
    const valid = sanitizeSocialLinks(rowA.social_media, rowA.portfolio_url);
    expect(valid.portfolioUrl).toBe("https://alya.example.test/work");
    expect(valid.socials.map((s) => s.platform)).toEqual([
      "instagram",
      "tiktok",
      "twitter",
      "youtube",
      "linkedin",
      "spotify",
    ]);
    expect(valid.socials.find((s) => s.platform === "instagram")?.href).toBe(
      "https://instagram.com/alya.stage"
    );

    const invalid = sanitizeSocialLinks(rowB.social_media, rowB.portfolio_url);
    expect(invalid.portfolioUrl).toBeNull();
    expect(invalid.socials).toEqual([]);
  });

  it("memastikan proyeksi SQL eksplisit tidak meminta kolom sensitif", () => {
    for (const projection of [PUBLIC_PERFORMER_CARD_COLUMNS, PUBLIC_PERFORMER_DETAIL_COLUMNS]) {
      expect(projection).not.toContain("*");
      expect(projection).not.toContain("email");
      expect(projection).not.toContain("whatsapp");
      expect(projection).not.toContain("full_name");
      expect(projection).not.toContain("birth_date");
      expect(projection).not.toContain("address");
      expect(projection).not.toContain("affiliate");
      expect(projection).not.toContain("referred");
      expect(projection).not.toContain("commission");
      expect(projection).not.toContain("membership_tier");
      expect(projection).not.toContain("qr_token");
      expect(projection).toContain("primary_interests");
    }
    expect(PUBLIC_EXPERIENCE_COLUMNS).not.toContain("*");
    expect(PUBLIC_PORTFOLIO_COLUMNS).not.toContain("*");
  });

  it("listPerformers dan getPerformer menghasilkan akses publik konsisten meski sesi berwenang mengembalikan baris tambahan", async () => {
    const rows = makeSyntheticRows();
    const selectedCols: Record<string, string> = {};
    const client = createMockSupabase({
      members: { data: rows, error: null },
      experiences: {
        data: [
          {
            id: "exp-1",
            role: "MC Utama",
            institution: "Bandung Creative Summit",
            start_date: "2025-02-01",
            end_date: null,
            is_current: true,
            description: "Memandu sesi utama.",
            location: "Bandung",
            sort_order: 0,
          },
        ],
        error: null,
      },
      portfolio: {
        data: [
          {
            id: "port-public",
            title: "Host Seminar Publik",
            description: "Dokumentasi panggung.",
            pillar: "public_speaking",
            item_type: "video",
            media_source: "youtube",
            media_url: "https://youtube.com/watch?v=abc",
            thumbnail_url: "https://cdn.example.test/thumb.webp",
            is_featured: true,
            is_public: true,
            view_count: 12,
            sort_order: 0,
          },
          {
            id: "port-private",
            title: "Draft Privat Rahasia",
            description: "Jangan tampil",
            pillar: "public_speaking",
            item_type: "video",
            media_source: "youtube",
            media_url: "https://youtube.com/watch?v=secret",
            thumbnail_url: null,
            is_featured: false,
            is_public: false,
            view_count: 0,
            sort_order: 1,
          },
        ],
        error: null,
      },
      onSelect(table, cols) {
        selectedCols[table] = cols;
      },
    });

    const listRes = await listPerformers(client as never);
    expect(listRes.status).toBe("ok");
    expect(listRes.performers.map((p) => p.username)).toEqual([
      "panggung-a",
      "panggung-b",
      "panggung-c",
    ]);
    expect(JSON.stringify(listRes.performers)).not.toContain("private@example.test");

    // Detail valid
    const detailA = await getPerformer("panggung-a", client as never);
    expect(detailA.status).toBe("ok");
    if (detailA.status === "ok") {
      expect(detailA.performer.publicContact.href).toBe(TEAM_CONTACT_HREF);
      expect(detailA.performer.portfolio.map((p) => p.id)).toEqual(["port-public"]);
      expect(detailA.performer.experiences).toHaveLength(1);
      const serialized = JSON.stringify(detailA.performer);
      expect(serialized).not.toContain("private@example.test");
      expect(serialized).not.toContain("Draft Privat Rahasia");
      expect(serialized).not.toContain("uuid-a");
    }

    // URL langsung ke akun admin / hidden / kosong -> missing
    const adminRes = await getPerformer("pengurus-rahasia", client as never);
    expect(adminRes.status).toBe("missing");

    const hiddenRes = await getPerformer("hidden-profile", client as never);
    expect(hiddenRes.status).toBe("missing");

    const blankRes = await getPerformer("   ", client as never);
    expect(blankRes.status).toBe("missing");
  });

  it("membedakan daftar kosong sah, detail missing, dan galat query atau koneksi", async () => {
    const emptyClient = createMockSupabase({ members: { data: [], error: null } });
    const emptyList = await listPerformers(emptyClient as never);
    expect(emptyList).toEqual({ status: "ok", performers: [] });

    const missingDetail = await getPerformer("tidak-ada", emptyClient as never);
    expect(missingDetail).toEqual({ status: "missing" });

    const errorClient = createMockSupabase({
      members: { data: null, error: { message: "permission denied" } },
    });
    const listErr = await listPerformers(errorClient as never);
    expect(listErr.status).toBe("error");
    if (listErr.status === "error") {
      expect(listErr.errorCode).toBe("query_failed");
      expect(listErr.performers).toEqual([]);
    }

    const detailErr = await getPerformer("panggung-a", errorClient as never);
    expect(detailErr).toEqual({ status: "error", errorCode: "query_failed" });

    const connErrClient = createMockSupabase({ throwOnMembers: true });
    const listConnErr = await listPerformers(connErrClient as never);
    expect(listConnErr.status).toBe("error");
    if (listConnErr.status === "error") {
      expect(listConnErr.errorCode).toBe("connection_failed");
    }

    const detailConnErr = await getPerformer("panggung-a", connErrClient as never);
    expect(detailConnErr).toEqual({ status: "error", errorCode: "connection_failed" });
  });

  it("menolak karya privat bahkan bila mapper detail menerima baris privat secara langsung", () => {
    const [rowA] = makeSyntheticRows();
    const detail = mapPerformerDetail(
      rowA,
      [],
      [
        {
          id: "priv-1",
          title: "Privat",
          description: null,
          pillar: "public_speaking",
          item_type: "image",
          media_source: "storage",
          media_url: "https://cdn.example.test/priv.webp",
          thumbnail_url: "https://cdn.example.test/priv.webp",
          is_featured: false,
          is_public: false,
          view_count: 3,
          sort_order: 0,
        },
      ]
    );
    expect(detail).not.toBeNull();
    expect(detail?.portfolio).toEqual([]);
  });
});
