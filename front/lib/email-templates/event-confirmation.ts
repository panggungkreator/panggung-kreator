import { containsPrivateMeetingUrl } from "@/lib/events/catalog";
import type { WorkshopTicketData } from "@/lib/events/workshop-ticket";
import { siteUrl } from "@/lib/seo";

export interface EventConfirmationEmailInput extends Omit<WorkshopTicketData, "posterUrl" | "posterAlt"> {
  posterUrl?: string | null;
  posterAlt?: string | null;
  qrCid?: string;
  mapsUrl?: string | null;
  deliveryMode: "offline" | "online";
  locationInstructions?: string | null;
  orderReference: string;
  totalAmount: number;
  orderAccessUrl: string;
  includesMembership: boolean;
  supportContact?: string | null;
}

function trustedPosterUrl(value?: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    if (url.origin === new URL(siteUrl).origin) return url.href;
    const storageUrls = [process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL, process.env.PROD_SUPABASE_URL];
    return storageUrls.some((base) => base && new URL(base).origin === url.origin) &&
      url.pathname.startsWith("/storage/v1/object/public/") ? url.href : null;
  } catch {
    return null;
  }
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
  const location = containsPrivateMeetingUrl(input.locationLabel) ? "Lihat detail di halaman pesanan" : input.locationLabel;
  const locationTitle = input.deliveryMode === "online" ? "Platform" : "Lokasi";
  const mapsUrl = input.deliveryMode === "offline" &&
    /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=-?[\d.]+,-?[\d.]+$/.test(input.mapsUrl ?? "")
    ? input.mapsUrl : null;
  const posterUrl = trustedPosterUrl(input.posterUrl);

  const accessNote =
    input.deliveryMode === "online"
      ? "Akses kelas online tersedia di halaman tiket terproteksi Anda melalui tombol di bawah."
      : input.locationInstructions && !containsPrivateMeetingUrl(input.locationInstructions)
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
  <table role="presentation" style="width:100%;background:#1e40af;border-radius:20px;">
    <tr><td align="center" style="padding:12px;">
      <table role="presentation" style="background:#fff;color:#18181b;border-radius:12px;width:100%;max-width:380px;text-align:left;">
        <tr><td style="padding:16px;overflow-wrap:anywhere;">
          <p style="margin:0 0 10px;font-size:12px;font-weight:bold;color:#1e3a8a;">Panggung Kreator</p>
          ${posterUrl ? `<img src="${escapeHtml(posterUrl)}" alt="${escapeHtml(input.posterAlt || input.eventTitle)}" width="348" style="display:block;width:100%;max-width:348px;height:auto;border-radius:8px;">` : ""}
          <h2 style="margin:10px 0 0;font-size:20px;">${escapeHtml(input.eventTitle)}</h2>
        </td></tr>
        <tr><td style="padding:12px 16px;border-top:1px dashed #a1a1aa;overflow-wrap:anywhere;">
          <strong>Jadwal</strong><br>${escapeHtml(input.scheduleWib)}<br>
          <strong>${locationTitle}</strong><br>${escapeHtml(location)}
          ${mapsUrl ? `<br><a href="${escapeHtml(mapsUrl)}">Buka di Google Maps</a>` : ""}<br>
          <strong>Peserta</strong><br>${escapeHtml(input.participantName)}<br>
          <strong>Kategori</strong><br>${escapeHtml(input.ticketName)} (${escapeHtml(priceText)})
        </td></tr>
        <tr><td align="center" style="padding:12px;border-top:1px dashed #a1a1aa;">
          ${input.qrCid ? `<img src="cid:${escapeHtml(input.qrCid)}" alt="QR kode tiket" width="192" height="192" style="display:block;max-width:100%;height:auto;">` : ""}
          <strong style="font-family:monospace;">Kode tiket: ${escapeHtml(input.ticketCode)}</strong>
        </td></tr>
      </table>
    </td></tr>
  </table>
  <p style="font-size:12px;">Referensi pesanan: ${escapeHtml(input.orderReference)}</p>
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
    `${locationTitle}: ${location}`,
    mapsUrl,
    accessNote,
    membershipNote,
    `Buka tiket: ${input.orderAccessUrl}`,
    input.supportContact ? `Bantuan: ${input.supportContact}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return { subject, html, text };
}
