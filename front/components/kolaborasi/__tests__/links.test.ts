import { describe, expect, it } from "vitest";
import {
  KOLABORASI_ANCHORS,
  KOLABORASI_WHATSAPP_HREF,
  KOLABORASI_HERO,
} from "../content";

describe("KS-01 kontrak tujuan tautan dan kontak halaman Kerja Sama", () => {
  it("menautkan hero ke daftar jalur kerja sama", () => {
    expect(KOLABORASI_HERO.ctaHref).toBe("#bentuk-kerja-sama");
    expect(KOLABORASI_ANCHORS.partnerPaths).toBe("bentuk-kerja-sama");
  });

  it("mempertahankan tujuan WhatsApp tim", () => {
    expect(KOLABORASI_WHATSAPP_HREF).toBe("https://wa.me/6287823239575");
  });
});
