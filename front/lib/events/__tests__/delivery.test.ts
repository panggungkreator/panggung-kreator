import { describe, expect, it } from "vitest";
import { buildEventConfirmationEmail, type EventConfirmationEmailInput } from "@/lib/email-templates/event-confirmation";
import { buildTicketQr, hashAccessToken } from "../delivery";

const input: EventConfirmationEmailInput = {
  participantName: "Rina Kartika",
  eventTitle: "Kelas Public Speaking Online",
  scheduleWib: "Jumat, 15 Januari 2027 · 19:00–21:00 WIB",
  deliveryMode: "online",
  locationLabel: "Zoom",
  orderReference: "EVT-20270115-ABC123",
  ticketCode: "TKT-99887766",
  ticketName: "Umum",
  totalAmount: 75000,
  orderAccessUrl: "https://panggungkreator.web.id/acara/kelas-online/pesanan/ord-1?t=tok",
  includesMembership: true,
  supportContact: "WA Admin 081234567890",
};

describe("AC-04.1 event confirmation delivery & token hashing", () => {
  it("embeds the QR and preserves a readable ticket", async () => {
    const qr = await buildTicketQr(input.ticketCode);
    expect(qr.content.subarray(1, 4).toString()).toBe("PNG");
    expect(qr.content.readUInt32BE(16)).toBe(384);
    const mail = buildEventConfirmationEmail({ ...input, qrCid: qr.cid, locationInstructions: "https://zoom.us/j/123" });
    expect(mail.html).toContain("cid:" + qr.cid);
    expect(mail.text).toContain("TKT-99887766");
    expect(mail.html).not.toContain("zoom.us/j/");
  });
  it("hashes tokens deterministically with SHA-256 and never returns plaintext", () => {
    const raw = "super-secret-magic-token";
    const h1 = hashAccessToken(raw);
    const h2 = hashAccessToken(raw);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(raw);
    expect(h1).toHaveLength(64);
  });

  it("renders confirmation email with protected order URL and without exposing raw meeting URLs", () => {
    const email = buildEventConfirmationEmail(input);

    expect(email.subject).toContain("EVT-20270115-ABC123");
    expect(email.html).toContain("TKT-99887766");
    expect(email.html).toContain("/acara/kelas-online/pesanan/ord-1");
    expect(email.html).not.toContain("zoom.us/j/");
    expect(email.html).not.toContain("meet.google.com/");
  });
});
