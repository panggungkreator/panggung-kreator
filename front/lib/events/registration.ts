import {
  validateProfileFields,
  type MembershipProfileFieldsInput,
  type ProfileFieldError,
} from "@/lib/membership/profile-fields";
import type { EventCustomQuestion } from "./catalog";

export type RegistrationMemberState =
  | "authenticated_active"
  | "authenticated_pending"
  | "anonymous_no_match"
  | "anonymous_existing_contact"
  | "conflict";

export type RegistrationMode = "guest" | "enroll" | "existing" | "verify";

/**
 * Menentukan mode pendaftaran berdasarkan status member & kebijakan acara:
 * - Member aktif selalu `existing` (tidak ditagih/diaktifkan ulang)
 * - Kontak cocok akun lama / akun pending / konflik identitas → `verify`
 * - Nonmember baru dengan checkbox ON → `enroll`
 * - Nonmember baru dengan checkbox OFF → `guest`
 */
export function resolveRegistrationMode(
  memberState: RegistrationMemberState,
  includesMembership: boolean
): RegistrationMode {
  if (memberState === "authenticated_active") {
    return "existing";
  }
  if (
    memberState === "anonymous_existing_contact" ||
    memberState === "authenticated_pending" ||
    memberState === "conflict"
  ) {
    return "verify";
  }
  return includesMembership ? "enroll" : "guest";
}

export interface RegistrationSubmissionInput extends MembershipProfileFieldsInput {
  mode: RegistrationMode;
  includesMembership: boolean;
  accepted_event_terms: boolean;
  accepted_membership_terms: boolean;
  customQuestions?: EventCustomQuestion[];
  answers?: Record<string, string>;
}

export function validateRegistrationSubmission(
  input: RegistrationSubmissionInput
): ProfileFieldError[] {
  const errors = validateProfileFields(input);

  if (!input.accepted_event_terms) {
    errors.push({
      field: "accepted_event_terms",
      message: "Anda harus menyetujui syarat dan kebijakan acara sebelum melanjutkan.",
    });
  }

  if (
    input.includesMembership &&
    input.mode === "enroll" &&
    !input.accepted_membership_terms
  ) {
    errors.push({
      field: "accepted_membership_terms",
      message:
        "Kelas ini menyertakan aktivasi membership. Anda wajib menyetujui ketentuan akun membership.",
    });
  }

  const answers = input.answers || {};
  for (const q of input.customQuestions || []) {
    const val = (answers[q.id] || "").trim();
    if (q.required && !val) {
      errors.push({
        field: `answers.${q.id}`,
        message: `Pertanyaan "${q.label}" wajib diisi.`,
      });
    }
    if (q.type === "select" && val && q.options && q.options.length > 0) {
      if (!q.options.includes(val)) {
        errors.push({
          field: `answers.${q.id}`,
          message: `Pilihan untuk "${q.label}" tidak valid.`,
        });
      }
    }
  }

  return errors;
}
