import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { mapPublicEventRow, type PublicEventCatalogItem } from "@/lib/events/public-catalog";
import { EventAgenda } from "./EventAgenda";

const now = new Date("2026-12-27T10:00:00+07:00");
const event = mapPublicEventRow({
  status: "published",
  allow_public_checkout: true,
  slug: "latihan-presentasi",
  events: {
    id: "1", title: "Latihan presentasi", is_published: true,
    event_date: "2026-12-27", start_time: "14:00", end_time: "16:00",
    location: "Bandung",
  },
}, [{
  id: "ticket", name: "Reguler", price: 75000, quota: 10, audience: "public",
  sales_start_at: null, sales_end_at: null, sort_order: 1,
}])!;

function render(events: PublicEventCatalogItem[], status: "ok" | "error" = "ok") {
  return renderToStaticMarkup(createElement(EventAgenda, { catalog: { status, events }, now }));
}

describe("Katalog acara", () => {
  it("membedakan gangguan katalog dan jadwal kosong", () => {
    const empty = render([]);
    expect(empty).toContain("Belum ada jadwal baru");
    expect(empty).toContain("public-speaking-practice.jpg");
    const error = render([], "error");
    expect(error).toContain("Muat ulang jadwal");
    expect(error).not.toContain("Belum ada jadwal baru");
  });

  it("menyorot satu acara dengan harga dan tautan detail", () => {
    const html = render([event]);
    expect(html).toContain('data-featured="true"');
    expect(html).toContain("Rp75.000");
    expect(html).toContain("14:00–16:00 WIB");
    expect(html).toContain('href="/acara/latihan-presentasi"');
  });

  it("mempertahankan tanggal dan keterangan poster dari katalog", () => {
    const html = render([{
      ...event,
      posterUrl: "/assets/landing-page/public-speaking.jpg",
      posterAlt: "Dokumentasi latihan bersama",
    }]);
    expect(html).toContain("27 Desember 2026");
    expect(html).toContain("Dokumentasi latihan bersama");
    expect(html).toContain("14:00–16:00 WIB");
  });

  it("menampilkan kelas online, tiket belum tersedia, dan kuota penuh", () => {
    const html = render([
      { ...event, deliveryMode: "online", tickets: [], includesMembership: true },
      { ...event, eventId: "2", tickets: [{ ...event.tickets[0], quota: 0 }] },
    ]);
    expect(html).toContain("Online");
    expect(html).toContain("Termasuk membership");
    expect(html).toContain("Biaya belum diketahui");
    expect(html).not.toContain("Gratis");
    expect(html).toContain("Kuota penuh");
    expect(html).not.toContain('data-featured="true"');
  });

  it("memisahkan acara yang berakhir hari ini dalam WIB dan pembatalan", () => {
    const html = render([
      { ...event, startTime: "08:00", endTime: "09:30" },
      { ...event, eventId: "2", status: "cancelled", eventDate: "2027-01-03" },
    ]);
    expect(html).toContain("Arsip acara");
    expect(html).toContain("Selesai");
    expect(html).toContain("Dibatalkan");
    expect(html).not.toContain("Pendaftaran dibuka");
  });
});
