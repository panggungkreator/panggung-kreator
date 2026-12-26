export interface MembershipProfileFieldsInput {
  full_name: string;
  whatsapp_number: string;
  email: string;
  stage_name?: string | null;
  instagram_handle?: string | null;
  tiktok_handle?: string | null;
  profession?: string | null;
}

export interface ProfileFieldError {
  field: string;
  message: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(raw: string): string {
  return (raw || "").trim().toLowerCase();
}

/**
 * Normalisasi nomor WhatsApp ke format internasional angka saja (contoh: 6281234567890).
 */
export function normalizeWhatsAppInternational(raw: string): string {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("62")) {
    return digits;
  }
  if (digits.startsWith("8")) {
    return `62${digits}`;
  }
  return digits;
}

export function normalizeSocialHandle(raw?: string | null): string {
  if (!raw) return "";
  return raw.trim().replace(/^@+/, "");
}

/**
 * Aturan validasi profil bersama dengan form checkout membership:
 * - full_name, whatsapp_number, email: wajib
 * - stage_name, instagram_handle, tiktok_handle, profession: opsional
 */
export function validateProfileFields(
  input: MembershipProfileFieldsInput
): ProfileFieldError[] {
  const errors: ProfileFieldError[] = [];

  if (!input.full_name?.trim() || input.full_name.trim().length < 2) {
    errors.push({
      field: "full_name",
      message: "Nama lengkap wajib diisi (minimal 2 karakter).",
    });
  }

  const email = normalizeEmail(input.email);
  if (!email || !EMAIL_REGEX.test(email)) {
    errors.push({
      field: "email",
      message: "Format alamat email tidak valid.",
    });
  }

  const wa = normalizeWhatsAppInternational(input.whatsapp_number);
  if (!wa || wa.length < 10 || wa.length > 15) {
    errors.push({
      field: "whatsapp_number",
      message: "Nomor WhatsApp wajib diisi dengan format yang valid (10–15 digit).",
    });
  }

  return errors;
}

export function extractOptionalProfileSnapshot(
  input: MembershipProfileFieldsInput
): Record<string, string> {
  const snapshot: Record<string, string> = {};
  if (input.stage_name?.trim()) snapshot.stage_name = input.stage_name.trim();
  const ig = normalizeSocialHandle(input.instagram_handle);
  if (ig) snapshot.instagram_handle = ig;
  const tt = normalizeSocialHandle(input.tiktok_handle);
  if (tt) snapshot.tiktok_handle = tt;
  if (input.profession?.trim()) snapshot.profession = input.profession.trim();
  return snapshot;
}
