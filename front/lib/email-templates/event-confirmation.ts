export interface EventConfirmationEmailInput {
  participantName: string;
  eventTitle: string;
  scheduleWib: string;
  deliveryMode: "offline" | "online";
  locationLabel: string;
  locationInstructions?: string | null;
  orderReference: string;
  ticketCode: string;
  ticketName: string;
  totalAmount: number;
  orderAccessUrl: string;
  includesMembership: boolean;
  supportContact?: string | null;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Template email konfirmasi tiket acara (AC-04.1).
 * Tautan rapat online privat TIDAK dicantumkan langsung di email — peserta membukanya
 * melalui halaman pesanan terproteksi (`orderAccessUrl`).
 */
export function buildEventConfirmationEmail(
  input: EventConfirmationEmailInput
): { subject: string; html: string; text: string } {
  const priceText =
    input.totalAmount <= 0
      ? "Gratis"
      : `Rp${input.totalAmount.toLocaleString("id-ID")}`;

  const subject = `Tiket Terkonfirmasi: ${input.eventTitle} (${input.orderReference})`;

  const accessNote =
    input.deliveryMode === "online"
      ? "Akses kelas online tersedia di halaman tiket terproteksi Anda melalui tombol di bawah."
      : input.locationInstructions
        ? `Petunjuk lokasi: ${input.locationInstructions}`
        : "Tunjukkan kode tiket Anda saat check-in di lokasi acara.";

  const membershipNote = input.includesMembership
    ? "Pendaftaran ini menyertakan aktivasi membership Panggung Kreator. Status aktivasi dapat dipantau di halaman tiket Anda."
    : "";

  const html = `<!doctype html>
<html lang="id">
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #2c2c2c; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 24px;">
  <h1 style="font-size: 20px; margin-bottom: 8px;">Tiket Anda Terkonfirmasi</h1>
  <p>Halo <strong>${escapeHtml(input.participantName)}</strong>,</p>
  <p>Pendaftaran Anda untuk <strong>${escapeHtml(input.eventTitle)}</strong> telah terkonfirmasi.</p>
  <table style="width: 100%; border-collapse: collapse; margin: 16px 0; border: 1px solid #e5e5e5;">
    <tr><td style="padding: 8px 12px; border-bottom: 1px solid #e5e5e5;"><strong>Referensi Pesanan</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #e5e5e5; font-family: monospace;">${escapeHtml(input.orderReference)}</td></tr>
    <tr><td style="padding: 8px 12px; border-bottom: 1px solid #e5e5e5;"><strong>Kode Tiket</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #e5e5e5; font-family: monospace;">${escapeHtml(input.ticketCode)}</td></tr>
    <tr><td style="padding: 8px 12px; border-bottom: 1px solid #e5e5e5;"><strong>Kategori</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #e5e5e5;">${escapeHtml(input.ticketName)} (${escapeHtml(priceText)})</td></tr>
    <tr><td style="padding: 8px 12px; border-bottom: 1px solid #e5e5e5;"><strong>Jadwal</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #e5e5e5;">${escapeHtml(input.scheduleWib)}</td></tr>
    <tr><td style="padding: 8px 12px;"><strong>${input.deliveryMode === "online" ? "Platform" : "Lokasi"}</strong></td><td style="padding: 8px 12px;">${escapeHtml(input.locationLabel)}</td></tr>
  </table>
  <p>${escapeHtml(accessNote)}</p>
  ${membershipNote ? `<p style="background: #ecfdf5; padding: 12px; border: 1px solid #a7f3d0;">${escapeHtml(membershipNote)}</p>` : ""}
  <p style="margin: 24px 0;">
    <a href="${escapeHtml(input.orderAccessUrl)}" style="display: inline-block; background: #2c2c2c; color: #ffffff; padding: 12px 20px; text-decoration: none; font-weight: bold;">Buka Tiket & Akses Acara</a>
  </p>
  ${input.supportContact ? `<p style="font-size: 12px; color: #666;">Butuh bantuan? Hubungi: ${escapeHtml(input.supportContact)}</p>` : ""}
</body>
</html>`;

  const text = [
    `Tiket Terkonfirmasi: ${input.eventTitle}`,
    `Halo ${input.participantName},`,
    `Referensi: ${input.orderReference}`,
    `Kode Tiket: ${input.ticketCode}`,
    `Kategori: ${input.ticketName} (${priceText})`,
    `Jadwal: ${input.scheduleWib}`,
    `${input.deliveryMode === "online" ? "Platform" : "Lokasi"}: ${input.locationLabel}`,
    accessNote,
    membershipNote,
    `Buka tiket: ${input.orderAccessUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  return { subject, html, text };
}
