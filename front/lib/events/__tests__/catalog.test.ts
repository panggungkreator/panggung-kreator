import { describe, expect, it } from "vitest";
import {
  generateEventSlug,
  parseJakartaDateTime,
  validatePublication,
  type PublicationValidationInput,
} from "../catalog";

const NOW = new Date("2026-12-24T02:00:00.000Z"); // 09:00 WIB

function makeValidOfflineInput(
  overrides: Partial<PublicationValidationInput> = {}
): PublicationValidationInput {
  return {
    title: "Workshop Public Speaking Bandung",
    slug: "workshop-public-speaking-bandung",
    delivery_mode: "offline",
    event_date: "2027-01-15",
    start_time: "09:00",
    end_time: "12:00",
    location: "Co-Working Braga Bandung",
    location_instructions: "Lantai 2, ruang auditorium",
    capacity: 30,
    poster_url: "https://example.com/poster.webp",
    poster_alt: "Poster Workshop Public Speaking Bandung",
    summary: "Workshop intensif berbicara di depan umum untuk kreator.",
    benefits: ["Latihan panggung langsung", "Feedback mentor"],
    full_description: "Materi lengkap struktur cerita, vokal, dan penguasaan panggung.",
    speakers: [{ name: "Aldi Pratama", role: "Mentor Public Speaking", bio: "10 tahun pengalaman" }],
    support_contact: "https://wa.me/6281234567890",
    refund_policy: "Pembatalan maksimal H-3 sebelum acara dimulai.",
    registration_opens_at: "2026-12-25T02:00:00.000Z",
    registration_closes_at: "2027-01-14T16:59:00.000Z",
    includes_membership: false,
    ticket_types: [
      {
        name: "Umum",
        price: 75000,
        quota: 30,
        audience: "public",
      },
    ],
    ...overrides,
  };
}

describe("AC-01.2 catalog validation & WIB schedule helpers", () => {
  it("parses Asia/Jakarta date+time into exact UTC instant", () => {
    const instant = parseJakartaDateTime("2027-01-15", "09:00");
    expect(instant?.toISOString()).toBe("2027-01-15T02:00:00.000Z");
  });

  it("generates clean unique-ready slug from title", () => {
    expect(generateEventSlug("Workshop Public Speaking #1 (Bandung)!")).toBe(
      "workshop-public-speaking-1-bandung"
    );
  });

  it("passes validation for a complete offline workshop", () => {
    const errors = validatePublication(makeValidOfflineInput(), NOW);
    expect(errors).toEqual([]);
  });

  it("rejects reversed event times and reversed registration window", () => {
    const errors = validatePublication(
      makeValidOfflineInput({
        start_time: "14:00",
        end_time: "12:00",
        registration_opens_at: "2027-01-10T02:00:00.000Z",
        registration_closes_at: "2027-01-05T02:00:00.000Z",
      }),
      NOW
    );

    const fields = errors.map((e) => e.field);
    expect(fields).toContain("end_time");
    expect(fields).toContain("registration_closes_at");
  });

  it("rejects negative price and zero quota on ticket types", () => {
    const errors = validatePublication(
      makeValidOfflineInput({
        ticket_types: [
          { name: "Umum", price: -5000, quota: 0, audience: "public" },
        ],
      }),
      NOW
    );

    const fields = errors.map((e) => e.field);
    expect(fields).toContain("ticket_types.0.price");
    expect(fields).toContain("ticket_types.0.quota");
  });

  it("rejects ticket category quotas exceeding event capacity", () => {
    const errors = validatePublication(
      makeValidOfflineInput({
        capacity: 30,
        ticket_types: [
          { name: "Umum", price: 50000, quota: 25, audience: "public" },
          { name: "Undangan", price: 0, quota: 10, audience: "invite" },
        ],
      }),
      NOW
    );

    expect(errors.some((e) => e.field === "ticket_types")).toBe(true);
  });

  it("rejects leaked private meeting URLs in public fields", () => {
    const errors = validatePublication(
      makeValidOfflineInput({
        delivery_mode: "online",
        location: "https://us02web.zoom.us/j/1234567890",
        summary: "Gabung di https://meet.google.com/abc-defg-hij",
        private_access: {
          meeting_url: "https://us02web.zoom.us/j/1234567890",
          access_instructions: "Masuk 10 menit sebelum mulai",
        },
      }),
      NOW
    );

    const fields = errors.map((e) => e.field);
    expect(fields).toContain("location");
    expect(fields).toContain("summary");
  });

  it("rejects incomplete draft when publishing (missing required fields and online private access)", () => {
    const errors = validatePublication(
      makeValidOfflineInput({
        delivery_mode: "online",
        location: "Zoom",
        poster_url: "",
        poster_alt: "",
        summary: "",
        full_description: "",
        support_contact: "",
        refund_policy: "",
        private_access: undefined,
      }),
      NOW
    );

    const fields = errors.map((e) => e.field);
    expect(fields).toContain("poster_url");
    expect(fields).toContain("summary");
    expect(fields).toContain("support_contact");
    expect(fields).not.toContain("refund_policy");
    expect(fields).toContain("private_access");
  });

  it("allows publication with a summary and no separate description", () => {
    const input = makeValidOfflineInput({ full_description: null });
    expect(validatePublication(input, NOW)).toEqual([]);
  });

  it("passes validation for a complete online class with public platform name and private access", () => {
    const errors = validatePublication(
      makeValidOfflineInput({
        delivery_mode: "online",
        location: "Zoom",
        location_instructions: "",
        private_access: {
          meeting_url: "https://us02web.zoom.us/j/987654321",
          access_instructions: "Link aktif 15 menit sebelum kelas dimulai.",
        },
      }),
      NOW
    );

    expect(errors).toEqual([]);
  });
});
