import { describe, expect, it } from "vitest";
import {
  normalizeEmail,
  normalizeWhatsAppInternational,
  validateProfileFields,
} from "@/lib/membership/profile-fields";
import {
  resolveRegistrationMode,
  validateRegistrationSubmission,
} from "../registration";

describe("AC-02.1 profile fields & registration mode contract", () => {
  it("normalizes email and international Indonesian WhatsApp numbers consistently", () => {
    expect(normalizeEmail("  User.Test@Example.COM ")).toBe("user.test@example.com");
    expect(normalizeWhatsAppInternational("0812-3456-7890")).toBe("6281234567890");
    expect(normalizeWhatsAppInternational("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalizeWhatsAppInternational("81234567890")).toBe("6281234567890");
  });

  it("requires full_name, whatsapp, and email; keeps stage_name/instagram/tiktok/profession optional", () => {
    const missing = validateProfileFields({
      full_name: "",
      whatsapp_number: "123",
      email: "invalid-email",
    });
    expect(missing.map((e) => e.field)).toEqual(
      expect.arrayContaining(["full_name", "whatsapp_number", "email"])
    );

    const validMinimal = validateProfileFields({
      full_name: "Budi Santoso",
      whatsapp_number: "081234567890",
      email: "budi@example.com",
    });
    expect(validMinimal).toEqual([]);
  });

  it("resolves all 4 combinations of memberState x includesMembership accurately", () => {
    expect(resolveRegistrationMode("anonymous_no_match", false)).toBe("guest");
    expect(resolveRegistrationMode("anonymous_no_match", true)).toBe("enroll");
    expect(resolveRegistrationMode("authenticated_active", false)).toBe("existing");
    expect(resolveRegistrationMode("authenticated_active", true)).toBe("existing");
    expect(resolveRegistrationMode("anonymous_existing_contact", false)).toBe("verify");
    expect(resolveRegistrationMode("anonymous_existing_contact", true)).toBe("verify");
    expect(resolveRegistrationMode("authenticated_pending", true)).toBe("verify");
    expect(resolveRegistrationMode("conflict", true)).toBe("verify");
  });

  it("blocks enroll submission if membership terms are not accepted", () => {
    const errors = validateRegistrationSubmission({
      mode: "enroll",
      includesMembership: true,
      full_name: "Siti Rahma",
      email: "siti@example.com",
      whatsapp_number: "081299998888",
      accepted_event_terms: true,
      accepted_membership_terms: false,
      customQuestions: [
        { id: "q1", label: "Tujuan ikut kelas?", type: "text", required: true },
      ],
      answers: { q1: "Ingin percaya diri" },
    });

    expect(errors.some((e) => e.field === "accepted_membership_terms")).toBe(true);
  });

  it("allows guest submission without membership terms when includesMembership is false", () => {
    const errors = validateRegistrationSubmission({
      mode: "guest",
      includesMembership: false,
      full_name: "Andi Wijaya",
      email: "andi@example.com",
      whatsapp_number: "081299997777",
      accepted_event_terms: true,
      accepted_membership_terms: false,
      customQuestions: [],
      answers: {},
    });

    expect(errors).toEqual([]);
  });
});
