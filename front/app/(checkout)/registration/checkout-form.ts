export interface IdentityFormValues {
  fullName: string;
  stageName: string;
  whatsapp: string;
  email: string;
  instagram: string;
  tiktok: string;
  profession: string;
}

export interface IdentityFieldErrors {
  fullName: string;
  whatsapp: string;
  email: string;
}

export const EMPTY_IDENTITY: IdentityFormValues = {
  fullName: "",
  stageName: "",
  whatsapp: "",
  email: "",
  instagram: "",
  tiktok: "",
  profession: "",
};

export const EMPTY_IDENTITY_ERRORS: IdentityFieldErrors = {
  fullName: "",
  whatsapp: "",
  email: "",
};

const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export function formatIndonesianPhone(raw: string): string {
  let cleaned = raw.replace(/\D/g, "");
  if (cleaned.length > 0 && cleaned[0] !== "0") {
    cleaned = `0${cleaned}`;
  }
  cleaned = cleaned.slice(0, 13);

  const parts: string[] = [];
  if (cleaned.length > 0) parts.push(cleaned.slice(0, 4));
  if (cleaned.length > 4) parts.push(cleaned.slice(4, 8));
  if (cleaned.length > 8) parts.push(cleaned.slice(8, 13));
  return parts.join("-");
}

export function cleanSocialHandleInput(raw: string): string {
  return raw.replace(/^@+/, "");
}

export function validateIdentity(form: IdentityFormValues): IdentityFieldErrors {
  const errors: IdentityFieldErrors = { ...EMPTY_IDENTITY_ERRORS };

  if (!form.fullName.trim()) {
    errors.fullName = "Nama lengkap wajib diisi.";
  }

  const trimmedWa = form.whatsapp.trim();
  if (!trimmedWa) {
    errors.whatsapp = "Nomor WhatsApp wajib diisi.";
  } else {
    const digits = trimmedWa.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 13) {
      errors.whatsapp = "Nomor WhatsApp harus terdiri dari 10 sampai 13 digit angka.";
    }
  }

  const trimmedEmail = form.email.trim();
  if (!trimmedEmail) {
    errors.email = "Alamat email wajib diisi.";
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = "Format email tidak valid (contoh: nama@email.com).";
  }

  return errors;
}

export function hasIdentityErrors(errors: IdentityFieldErrors): boolean {
  return Boolean(errors.fullName || errors.whatsapp || errors.email);
}

export function getFirstIdentityErrorField(
  errors: IdentityFieldErrors
): keyof IdentityFieldErrors | null {
  if (errors.fullName) return "fullName";
  if (errors.whatsapp) return "whatsapp";
  if (errors.email) return "email";
  return null;
}

export interface CheckoutSubmissionOptions {
  packageId?: string;
  usedVoucherCode?: string;
  referralCode?: string;
}

export interface CheckoutSubmissionPayload {
  fullName: string;
  stageName: string;
  whatsapp: string;
  email: string;
  instagram: string;
  tiktok: string;
  profession: string;
  packageId?: string;
  usedVoucherCode?: string;
  referralCode?: string;
}

export function toCheckoutPayload(
  form: IdentityFormValues,
  options: CheckoutSubmissionOptions
): CheckoutSubmissionPayload {
  const fullName = form.fullName.trim();
  const stageName = form.stageName.trim() || fullName;

  return {
    fullName,
    stageName,
    whatsapp: form.whatsapp.trim(),
    email: form.email.trim(),
    instagram: form.instagram.replace(/^@+/, "").trim(),
    tiktok: form.tiktok.replace(/^@+/, "").trim(),
    profession: form.profession.trim(),
    packageId: options.packageId,
    usedVoucherCode: options.usedVoucherCode,
    referralCode: options.referralCode,
  };
}
