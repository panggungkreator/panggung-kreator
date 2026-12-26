export interface AdminMembershipAlertEmailInput {
  memberName: string;
  whatsappNormalized: string | null;
  sourceType: "membership_checkout" | "event_bundle";
  sourceReference: string;
  amount: number;
  activatedAtWib: string;
  waInviteStatus: string;
  waInviteError?: string | null;
  adminDashboardUrl: string;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const STATUS_LABELS: Record<string, string> = {
  sent: "Undangan WA terkirim ke penyedia",
  queued: "Menunggu pengiriman WA",
  failed: "Gagal terkirim — perlu tindak lanjut admin",
  needs_followup: "Perlu tindak lanjut manual admin",
  not_configured: "Kanal WA resmi belum dikonfigurasi — perlu tindak lanjut",
  skipped_no_opt_in: "Peserta tidak memilih opt-in WA (CTA tetap tampil di web)",
};

/**
 * WA-02: Email internal ke penerima berwenang untuk setiap aktivasi membership baru.
 * Berisi nama, nomor WA, tombol hubungi (wa.me), asal membership, referensi, nominal,
 * waktu aktivasi WIB, dan status undangan WA saat itu.
 * Tidak pernah menyertakan kredensial login ataupun tautan grup WA mentah.
 */
export function buildAdminMembershipAlertEmail(
  input: AdminMembershipAlertEmailInput
): { subject: string; html: string; text: string } {
  const sourceLabel =
    input.sourceType === "event_bundle"
      ? "Bundel Kelas / Workshop"
      : "Checkout Membership";

  const amountLabel =
    input.amount <= 0
      ? "Gratis (Bundel)"
      : `Rp${input.amount.toLocaleString("id-ID")}`;

  const statusLabel = STATUS_LABELS[input.waInviteStatus] || input.waInviteStatus;
  const cleanWa = (input.whatsappNormalized || "").replace(/\D/g, "");
  const waMeUrl = cleanWa.length >= 10 ? `https://wa.me/${cleanWa}` : null;

  const subject = `[Aktivasi Member] ${input.memberName} — ${sourceLabel} (${input.sourceReference})`;

  const html = `<!doctype html>
<html lang="id">
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #1e293b; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 24px;">
  <h1 style="font-size: 18px; margin-bottom: 8px;">Aktivasi Membership Baru</h1>
  <p style="font-size: 13px; color: #475569; margin-top: 0;">Notifikasi internal tim operasional Panggung Kreator.</p>
  <table style="width: 100%; border-collapse: collapse; margin: 16px 0; border: 1px solid #e2e8f0; font-size: 13px;">
    <tr><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;"><strong>Nama</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(input.memberName)}</td></tr>
    <tr><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;"><strong>WhatsApp</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-family: monospace;">${escapeHtml(cleanWa || "Tidak valid / kosong")}</td></tr>
    <tr><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;"><strong>Asal Membership</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(sourceLabel)}</td></tr>
    <tr><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;"><strong>Referensi</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-family: monospace;">${escapeHtml(input.sourceReference)}</td></tr>
    <tr><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;"><strong>Nominal</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-family: monospace;">${escapeHtml(amountLabel)}</td></tr>
    <tr><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;"><strong>Waktu Aktivasi</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(input.activatedAtWib)}</td></tr>
    <tr><td style="padding: 8px 12px;"><strong>Status Undangan WA</strong></td><td style="padding: 8px 12px;">${escapeHtml(statusLabel)}${input.waInviteError ? `<br/><span style="color:#b91c1c;font-size:12px;">Catatan: ${escapeHtml(input.waInviteError)}</span>` : ""}</td></tr>
  </table>
  <div style="margin: 20px 0;">
    ${waMeUrl ? `<a href="${escapeHtml(waMeUrl)}" style="display: inline-block; background: #16a34a; color: #ffffff; padding: 10px 18px; text-decoration: none; font-weight: bold; margin-right: 8px;">Hubungi via WhatsApp</a>` : ""}
    <a href="${escapeHtml(input.adminDashboardUrl)}" style="display: inline-block; background: #0f172a; color: #ffffff; padding: 10px 18px; text-decoration: none; font-weight: bold;">Buka Antrean Tindak Lanjut</a>
  </div>
</body>
</html>`;

  const text = [
    `Aktivasi Membership Baru (${sourceLabel})`,
    `Nama: ${input.memberName}`,
    `WhatsApp: ${cleanWa || "Tidak valid / kosong"}`,
    `Referensi: ${input.sourceReference}`,
    `Nominal: ${amountLabel}`,
    `Waktu: ${input.activatedAtWib}`,
    `Status Undangan WA: ${statusLabel}`,
    input.waInviteError ? `Catatan: ${input.waInviteError}` : "",
    waMeUrl ? `Hubungi WA: ${waMeUrl}` : "",
    `Dashboard Admin: ${input.adminDashboardUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  return { subject, html, text };
}
