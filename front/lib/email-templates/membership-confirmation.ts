export interface MembershipConfirmationEmailInput {
  memberName: string;
  email: string;
  username: string;
  password: string;
  loginUrl: string;
  whatsappGroupUrl?: string | null;
  variant?: "auto_verified" | "free_registration" | "manual_confirmed";
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHref(url: string): string {
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return escapeHtml(trimmed);
  }
  return "#";
}

/**
 * Email konfirmasi aktivasi akun & kredensial member Panggung Kreator Akademi.
 * Urutan aksi dirancang terpandu:
 * 1. Gabung Grup WhatsApp Member (diletakkan di awal agar member langsung masuk komunitas)
 * 2. Kredensial Login & tombol masuk ke platform
 */
export function buildMembershipConfirmationEmail(
  input: MembershipConfirmationEmailInput
): { subject: string; html: string; text: string } {
  const variant = input.variant ?? "manual_confirmed";

  const copyByVariant = {
    auto_verified: {
      subject: "Pembayaran Berhasil & Kredensial Akun - Panggung Kreator",
      headerSubtitle: "Pembayaran Berhasil & Akses Akun Akademi",
      heading: "Selamat, Pembayaran Anda Berhasil!",
      introHtml:
        "Pembayaran QRIS Anda untuk bergabung di <strong style=\"color: #0f172a;\">Panggung Kreator Akademi</strong> telah terverifikasi secara otomatis. Akun Anda kini telah aktif sepenuhnya.",
      introText:
        "Pembayaran QRIS Anda untuk bergabung di Panggung Kreator Akademi telah terverifikasi secara otomatis. Akun Anda kini telah aktif sepenuhnya.",
    },
    free_registration: {
      subject: "Pendaftaran Berhasil & Kredensial Akun - Panggung Kreator",
      headerSubtitle: "Pendaftaran Berhasil & Akses Akun Akademi",
      heading: "Selamat, Pendaftaran Anda Berhasil!",
      introHtml:
        "Pendaftaran Anda untuk bergabung di <strong style=\"color: #0f172a;\">Panggung Kreator Akademi</strong> telah terverifikasi secara otomatis. Akun Anda kini telah aktif sepenuhnya.",
      introText:
        "Pendaftaran Anda untuk bergabung di Panggung Kreator Akademi telah terverifikasi secara otomatis. Akun Anda kini telah aktif sepenuhnya.",
    },
    manual_confirmed: {
      subject: "Pembayaran Terkonfirmasi & Kredensial Akun - Panggung Kreator",
      headerSubtitle: "Pembayaran Terkonfirmasi & Akses Akun Akademi",
      heading: "Selamat, Pembayaran Anda Terkonfirmasi!",
      introHtml:
        "Pembayaran Anda untuk bergabung di <strong style=\"color: #0f172a;\">Panggung Kreator Akademi</strong> telah berhasil kami verifikasi. Akun Anda kini telah aktif sepenuhnya.",
      introText:
        "Pembayaran Anda untuk bergabung di Panggung Kreator Akademi telah berhasil kami verifikasi. Akun Anda kini telah aktif sepenuhnya.",
    },
  }[variant];

  const hasWhatsAppInvite = Boolean(input.whatsappGroupUrl?.trim());
  const communityCtaUrl = sanitizeHref(
    hasWhatsAppInvite ? input.whatsappGroupUrl! : input.loginUrl
  );
  const safeLoginUrl = sanitizeHref(input.loginUrl);

  const safeName = escapeHtml(input.memberName || "Kreator");
  const safeEmail = escapeHtml(input.email);
  const safeUsername = escapeHtml(input.username);
  const safePassword = escapeHtml(input.password);

  const communityTitle = hasWhatsAppInvite
    ? "Gabung Grup WhatsApp Member"
    : "Akses Grup WhatsApp di Akun Anda";
  const communityDescription = hasWhatsAppInvite
    ? "Masuk ke grup resmi member aktif untuk info jadwal kelas, materi, dan diskusi bersama kreator lainnya."
    : "Akses tautan grup WhatsApp resmi member aktif Panggung Kreator tersedia di halaman akun membership Anda.";
  const communityButtonLabel = hasWhatsAppInvite
    ? "Gabung ke Grup WhatsApp &rarr;"
    : "Buka Akun Membership &rarr;";

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(copyByVariant.subject)}</title>
  <style>
    a[x-apple-data-detectors] {
      color: inherit !important;
      text-decoration: none !important;
      font-size: inherit !important;
      font-family: inherit !important;
      font-weight: inherit !important;
      line-height: inherit !important;
    }
    .no-link a {
      color: #0f172a !important;
      text-decoration: none !important;
    }
    @media only screen and (max-width: 600px) {
      .email-shell {
        padding: 16px 10px !important;
      }
      .email-header {
        padding: 24px 20px !important;
      }
      .email-body {
        padding: 24px 20px !important;
      }
      .card-pad {
        padding: 18px 16px !important;
      }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; color: #18181b; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f4f4f5;">
    <tr>
      <td align="center" class="email-shell" style="padding: 32px 16px;">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 560px; background-color: #ffffff; border: 1px solid #e4e4e7; border-radius: 16px; overflow: hidden;">
          <!-- Brand Accent Bar -->
          <tr>
            <td style="height: 4px; background-color: #bc151b; font-size: 0; line-height: 0;">&nbsp;</td>
          </tr>

          <!-- Header -->
          <tr>
            <td class="email-header" style="background-color: #18181b; padding: 28px 32px; text-align: center;">
              <div style="font-size: 20px; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase; color: #ffffff; margin: 0;">
                PANGGUNG KREATOR
              </div>
              <p style="margin: 6px 0 14px 0; font-size: 13px; color: #a1a1aa; line-height: 1.4;">
                ${escapeHtml(copyByVariant.headerSubtitle)}
              </p>
              <span style="display: inline-block; background-color: #14532d; color: #bbf7d0; border: 1px solid #166534; font-size: 11px; font-weight: 700; letter-spacing: 0.6px; text-transform: uppercase; padding: 4px 12px; border-radius: 999px;">
                &#10003; Akun Aktif
              </span>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td class="email-body" style="padding: 32px;">
              <!-- Greeting & Intro -->
              <h1 style="margin: 0 0 12px 0; font-size: 20px; font-weight: 800; color: #0f172a; line-height: 1.3;">
                ${escapeHtml(copyByVariant.heading)}
              </h1>
              <p style="margin: 0 0 10px 0; font-size: 15px; color: #1e293b; line-height: 1.6;">
                Halo <strong style="color: #0f172a;">${safeName}</strong>,
              </p>
              <p style="margin: 0 0 24px 0; font-size: 14px; color: #475569; line-height: 1.65;">
                ${copyByVariant.introHtml}
              </p>

              <!-- STEP 1: WHATSAPP GROUP (TOP PRIORITY) -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; margin: 0 0 24px 0;">
                <tr>
                  <td class="card-pad" style="padding: 20px 22px;">
                    <div style="font-size: 11px; font-weight: 700; letter-spacing: 0.9px; text-transform: uppercase; color: #15803d; margin: 0 0 6px 0;">
                      Langkah 1 &middot; Komunitas Member
                    </div>
                    <div style="font-size: 16px; font-weight: 700; color: #14532d; margin: 0 0 6px 0; line-height: 1.35;">
                      ${communityTitle}
                    </div>
                    <p style="margin: 0 0 16px 0; font-size: 13px; color: #166534; line-height: 1.55;">
                      ${communityDescription}
                    </p>
                    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td align="center">
                          <a href="${communityCtaUrl}" target="_blank" style="display: block; width: 100%; box-sizing: border-box; background-color: #15803d; color: #ffffff; padding: 13px 20px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 14px; text-align: center; line-height: 1.2;">
                            ${communityButtonLabel}
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- STEP 2: LOGIN CREDENTIALS -->
              <div style="font-size: 11px; font-weight: 700; letter-spacing: 0.9px; text-transform: uppercase; color: #64748b; margin: 0 0 10px 0;">
                Langkah 2 &middot; Kredensial Login Platform
              </div>

              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; margin: 0 0 16px 0;">
                <tr>
                  <td class="card-pad" style="padding: 6px 20px;">
                    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="padding: 13px 0; border-bottom: 1px solid #e2e8f0; width: 96px; font-size: 12px; font-weight: 600; color: #64748b; vertical-align: middle;">
                          Email
                        </td>
                        <td class="no-link" style="padding: 13px 0; border-bottom: 1px solid #e2e8f0; font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace; font-size: 13px; font-weight: 700; color: #0f172a; word-break: break-all; vertical-align: middle;">
                          <span style="color: #0f172a; text-decoration: none;">${safeEmail}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 13px 0; border-bottom: 1px solid #e2e8f0; width: 96px; font-size: 12px; font-weight: 600; color: #64748b; vertical-align: middle;">
                          Username
                        </td>
                        <td style="padding: 13px 0; border-bottom: 1px solid #e2e8f0; font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace; font-size: 13px; font-weight: 700; color: #0f172a; word-break: break-all; vertical-align: middle;">
                          ${safeUsername}
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 13px 0; width: 96px; font-size: 12px; font-weight: 600; color: #64748b; vertical-align: middle;">
                          Password
                        </td>
                        <td style="padding: 13px 0; vertical-align: middle;">
                          <span style="display: inline-block; background-color: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 4px 10px; font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace; font-size: 13px; font-weight: 700; color: #0f172a; letter-spacing: 0.3px;">
                            ${safePassword}
                          </span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Login CTA -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin: 0 0 12px 0;">
                <tr>
                  <td align="center">
                    <a href="${safeLoginUrl}" target="_blank" style="display: block; width: 100%; box-sizing: border-box; background-color: #18181b; color: #ffffff; padding: 13px 20px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 14px; text-align: center; line-height: 1.2;">
                      Masuk ke Akun Saya &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin: 0 0 28px 0; font-size: 12px; color: #64748b; line-height: 1.5; text-align: center;">
                Demi keamanan akun, segera ubah password sementara Anda melalui halaman profil setelah login.
              </p>

              <!-- Footer -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="border-top: 1px solid #e4e4e7;">
                <tr>
                  <td style="padding-top: 20px;">
                    <p style="margin: 0 0 14px 0; font-size: 12px; color: #64748b; line-height: 1.6;">
                      Jika Anda mengalami kendala atau membutuhkan bantuan, silakan balas langsung email ini untuk menghubungi tim support kami.
                    </p>
                    <p style="margin: 0; font-size: 13px; color: #334155; line-height: 1.6;">
                      Salam hangat,<br />
                      <strong style="color: #0f172a;">Tim Panggung Kreator</strong><br />
                      <span style="font-size: 11px; color: #94a3b8;">#OneStageOneProgress</span>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    copyByVariant.heading,
    "",
    `Halo ${input.memberName || "Kreator"},`,
    copyByVariant.introText,
    "",
    "LANGKAH 1 - KOMUNITAS MEMBER",
    communityTitle,
    communityDescription,
    `${hasWhatsAppInvite ? "Gabung Grup WhatsApp" : "Buka Akun Membership"}: ${hasWhatsAppInvite ? input.whatsappGroupUrl : input.loginUrl}`,
    "",
    "LANGKAH 2 - KREDENSIAL LOGIN PLATFORM",
    `Email: ${input.email}`,
    `Username: ${input.username}`,
    `Password: ${input.password}`,
    `Login: ${input.loginUrl}`,
    "",
    "Demi keamanan akun, segera ubah password sementara Anda melalui halaman profil setelah login.",
    "",
    "Salam hangat,",
    "Tim Panggung Kreator",
  ].join("\n");

  return {
    subject: copyByVariant.subject,
    html,
    text,
  };
}
