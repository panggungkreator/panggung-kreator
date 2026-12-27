import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  EMPTY_IDENTITY,
  formatIndonesianPhone,
  hasIdentityErrors,
  toCheckoutPayload,
  validateIdentity,
  type IdentityFormValues,
} from "../checkout-form";
import { IdentityStep } from "../IdentityStep";

describe("RG-03 validasi identitas, normalisasi, dan payload checkout", () => {
  it("memvalidasi nama wajib, 9/10/13/14 digit WA, email salah, dan spasi saja", () => {
    const emptyErr = validateIdentity({
      ...EMPTY_IDENTITY,
      fullName: "   ",
      whatsapp: "   ",
      email: "   ",
    });
    expect(hasIdentityErrors(emptyErr)).toBe(true);
    expect(emptyErr.fullName).toBeTruthy();
    expect(emptyErr.whatsapp).toBeTruthy();
    expect(emptyErr.email).toBeTruthy();

    // 9 digit ditolak, 10 dan 13 digit diterima, 14 digit ditolak
    expect(
      validateIdentity({ ...EMPTY_IDENTITY, fullName: "Alya", whatsapp: "081234567", email: "a@b.co" })
        .whatsapp
    ).toBeTruthy();
    expect(
      validateIdentity({ ...EMPTY_IDENTITY, fullName: "Alya", whatsapp: "0812-3456-78", email: "a@b.co" })
        .whatsapp
    ).toBe("");
    expect(
      validateIdentity({
        ...EMPTY_IDENTITY,
        fullName: "Alya",
        whatsapp: "0812-3456-78901",
        email: "a@b.co",
      }).whatsapp
    ).toBe("");
    expect(
      validateIdentity({
        ...EMPTY_IDENTITY,
        fullName: "Alya",
        whatsapp: "08123456789012",
        email: "a@b.co",
      }).whatsapp
    ).toBeTruthy();

    // Email tidak valid
    expect(
      validateIdentity({
        ...EMPTY_IDENTITY,
        fullName: "Alya",
        whatsapp: "08123456789",
        email: "bukan-email",
      }).email
    ).toBeTruthy();
  });

  it("menormalisasi nomor WA, @ ganda, nama panggung kosong, profesi kosong, dan Unicode pada payload tanpa mengirim harga", () => {
    expect(formatIndonesianPhone("81234567890")).toBe("0812-3456-7890");
    expect(formatIndonesianPhone("0812-3456-78901999")).toBe("0812-3456-78901");

    const form: IdentityFormValues = {
      fullName: "  Rani Kusuma — Étoile  ",
      stageName: "   ",
      whatsapp: "0812-3456-7890",
      email: "  rani@example.test  ",
      instagram: "@@rani.panggung",
      tiktok: "@@@rani_tt",
      profession: "   ",
    };

    const payload = toCheckoutPayload(form, {
      packageId: "pkg-1",
      usedVoucherCode: "HEMAT20",
      referralCode: "ALDI2026",
    });

    expect(payload).toEqual({
      fullName: "Rani Kusuma — Étoile",
      stageName: "Rani Kusuma — Étoile",
      whatsapp: "0812-3456-7890",
      email: "rani@example.test",
      instagram: "rani.panggung",
      tiktok: "rani_tt",
      profession: "",
      packageId: "pkg-1",
      usedVoucherCode: "HEMAT20",
      referralCode: "ALDI2026",
    });
    expect("finalPrice" in payload).toBe(false);
    expect("finalAmount" in payload).toBe(false);
  });

  it("merender 7 field dengan label permanen, penanda opsional, autocomplete, dan ARIA error", () => {
    const html = renderToStaticMarkup(
      createElement(IdentityStep, {
        values: EMPTY_IDENTITY,
        errors: {
          fullName: "Nama lengkap wajib diisi.",
          whatsapp: "",
          email: "Format email tidak valid.",
        },
        onChange: () => {},
        onSubmit: () => {},
      })
    );

    expect(html).toContain('id="checkout-form"');
    expect(html).toContain('for="checkout-fullName"');
    expect(html).toContain('for="checkout-whatsapp"');
    expect(html).toContain('for="checkout-email"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="checkout-fullName-error"');
    expect(html).toContain('autoComplete="name"');
    expect(html).toContain('autoComplete="tel"');
    expect(html).toContain('autoComplete="email"');
    expect(html).toContain("Opsional");
    expect(html).toContain("Nama lengkap wajib diisi.");
  });
});
