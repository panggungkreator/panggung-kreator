import { describe, expect, it } from "vitest";
import { mapPublicEventRow } from "../public-catalog";
import { formatTicketInput, googleMapsUrl, mergeWorkshopText, parseMapPoint, safeWorkshopHtml, ticketAmountFits } from "../workshop-details";

describe("workshop details", () => {
  it("combines legacy text once and retains rich blocks", () => {
    expect(mergeWorkshopText("A", "A").text).toBe("A");
    expect(mergeWorkshopText("", "B").text).toBe("B");
    const result = mergeWorkshopText("A", "B", { descriptionHtml: "<p><strong>B</strong></p>" });
    expect(result.text).toBe("A\n\nB");
    expect(result.html).toContain("<strong>B</strong>");
    expect(mergeWorkshopText("<img>", "B", { descriptionHtml: "<p>B</p>" }).html).toContain("&lt;img&gt;");
    expect(mergeWorkshopText("Cuplikan", "Teks utuh", { singleDescription: true }).text).toBe("Teks utuh");
  });
  it("accepts a pasted Google Maps point and rejects incomplete coordinates", () => {
    expect(parseMapPoint("-6.9175, 107.6191")).toEqual({ latitude: -6.9175, longitude: 107.6191 });
    expect(parseMapPoint("0, 0")).toEqual({ latitude: 0, longitude: 0 });
    for (const raw of ["", ", 107", "91, 1", "0, -181", "1,2,3", "0x11, 0"]) {
      expect(parseMapPoint(raw)).toBeNull();
    }
  });
  it("formats while typing and anchors the caret to digits", () => {
    expect(formatTicketInput("10000000000", 11)).toEqual({ display: "10.000.000.000", caret: 14, price: 10000000000 });
    expect(formatTicketInput("192.345", 2)).toMatchObject({ display: "192.345", caret: 2 });
    expect(formatTicketInput("Rp 75.000", 9).price).toBe(75000);
    expect(formatTicketInput("", 0)).toEqual({ display: "", caret: 0, price: 0 });
    expect(formatTicketInput("-500", 4).price).toBeNaN();
    expect(formatTicketInput("1,50", 4).price).toBeNaN();
    expect(formatTicketInput("9007199254740993", 16).price).toBeNaN();
    expect(ticketAmountFits(10000000000, 0)).toBe(false);
    expect(ticketAmountFits(2147483647, 1)).toBe(false);
    expect(ticketAmountFits(2147483647, 0)).toBe(true);
  });
  it("links valid coordinates, including zero, and rejects invalid coordinates", () => {
    expect(googleMapsUrl({ latitude: 0, longitude: 107.6191 })).toBe(
      "https://www.google.com/maps/search/?api=1&query=0,107.6191"
    );
    expect(googleMapsUrl({ latitude: -90.1, longitude: 0 })).toBeNull();
    expect(googleMapsUrl({ latitude: 0, longitude: 181 })).toBeNull();
    expect(googleMapsUrl({ latitude: Number.NaN, longitude: 0 })).toBeNull();
  });

  it("projects workshop formatting and only links maps for in-person events", () => {
    const row = {
      slug: "workshop",
      status: "published",
      events: { id: "1", is_published: true },
      options: {
        workshop: {
          coordinates: { latitude: -6.9175, longitude: 107.6191 },
          summaryHtml: "<b>Latihan</b>",
        },
      },
    };
    expect(mapPublicEventRow({ ...row, delivery_mode: "offline" }, [])).toMatchObject({
      googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=-6.9175,107.6191",
      workshopText: { summaryHtml: "<b>Latihan</b>" },
    });
    expect(mapPublicEventRow({ ...row, delivery_mode: "online" }, [])?.googleMapsUrl).toBeNull();
    expect(mapPublicEventRow({ ...row, options: {} }, [])?.googleMapsUrl).toBeNull();
  });

  it("renders only formatting tags and escapes attributed or unsupported tags", () => {
    const unsafe = '<ol><li><b>Latihan</b></li></ol><p onclick="x()">Teks</p><img src=x onerror=x()>';
    expect(safeWorkshopHtml(unsafe)).toBe(
      '<ol><li><b>Latihan</b></li></ol>&lt;p onclick="x()"&gt;Teks</p>&lt;img src=x onerror=x()&gt;'
    );
    expect(safeWorkshopHtml("Teks &lt;b&gt;")).toBe("Teks &lt;b&gt;");
    expect(safeWorkshopHtml(null)).toBeNull();
  });

  it("keeps block editor headings, quotes, and numbered lists that start above one", () => {
    const blocks = '<h2>Praktik</h2><blockquote><p>Catatan</p></blockquote><ol start="3"><li><p>Latihan</p></li></ol>';
    expect(safeWorkshopHtml(blocks)).toBe(blocks);
    expect(safeWorkshopHtml('<ol start="3" onclick="x()">')).toBe('&lt;ol start="3" onclick="x()"&gt;');
  });
});
