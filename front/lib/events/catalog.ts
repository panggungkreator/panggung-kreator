import { ticketAmountFits, type WorkshopDetails } from "./workshop-details";
import { calculateDynamicFee, type GlobalPaymentFeeSettings } from "@/lib/payments/fee-config";

export type DeliveryMode = "offline" | "online";

export type EventRegistrationStatus =
  | "draft"
  | "published"
  | "closed"
  | "completed"
  | "cancelled";

export type TicketAudience = "public" | "member" | "invite";

export interface EventSpeaker {
  name: string;
  role: string;
  bio?: string;
  photo_url?: string;
}

export interface EventCustomQuestion {
  id: string;
  label: string;
  type: "text" | "textarea" | "select";
  required: boolean;
  options?: string[];
}

export interface EventOperationalOptions {
  qr_checkin: boolean;
  online_access: boolean;
  reminders: boolean;
  certificate: boolean;
  voucher: boolean;
  waitlist: boolean;
}

export interface EventRegistrationOptions extends EventOperationalOptions {
  workshop?: WorkshopDetails;
}

export const DEFAULT_OPERATIONAL_OPTIONS: EventOperationalOptions = {
  qr_checkin: false,
  online_access: false,
  reminders: false,
  certificate: false,
  voucher: false,
  waitlist: false,
};

export interface TicketTypeInput {
  id?: string;
  name: string;
  price: number;
  quota: number;
  sales_start_at?: string | null;
  sales_end_at?: string | null;
  audience: TicketAudience;
  sort_order?: number;
  archived_at?: string | null;
  fee_mode?: "global" | "custom";
  fee_type?: "flat" | "percentage" | null;
  fee_value?: number | null;
}

export interface EventPrivateAccessInput {
  meeting_url?: string | null;
  access_instructions?: string | null;
  valid_from?: string | null;
  valid_until?: string | null;
}

export interface PublicationValidationInput {
  title: string;
  slug: string;
  delivery_mode: DeliveryMode;
  event_date: string;
  start_time: string;
  end_time?: string | null;
  location: string;
  location_instructions?: string | null;
  capacity: number;
  poster_url?: string | null;
  poster_alt?: string | null;
  summary?: string | null;
  benefits?: string[];
  full_description?: string | null;
  speakers?: EventSpeaker[];
  support_contact?: string | null;
  refund_policy?: string | null;
  registration_opens_at?: string | null;
  registration_closes_at?: string | null;
  includes_membership?: boolean;
  ticket_types: TicketTypeInput[];
  private_access?: EventPrivateAccessInput | null;
}

export interface ValidationError {
  field: string;
  message: string;
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^\d{2}:\d{2}(?::\d{2})?$/;

const PRIVATE_MEETING_URL_PATTERNS: RegExp[] = [
  /https?:\/\/[^\s]*zoom\.us\b/i,
  /https?:\/\/meet\.google\.com\b/i,
  /https?:\/\/teams\.microsoft\.com\b/i,
  /https?:\/\/[^\s]*webex\.com\b/i,
  /\b(?:us\d+web\.)?zoom\.us\/[jw]\//i,
  /\bmeet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}\b/i,
];

export function generateEventSlug(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Mengurai tanggal (YYYY-MM-DD) dan jam (HH:mm atau HH:mm:ss) dalam zona waktu Asia/Jakarta (WIB, UTC+07:00)
 * menjadi objek Date (UTC instant).
 */
export function parseJakartaDateTime(
  dateStr: string,
  timeStr: string
): Date | null {
  if (!dateStr || !timeStr) return null;
  const cleanDate = dateStr.trim();
  const cleanTime = timeStr.trim();
  if (!DATE_REGEX.test(cleanDate) || !TIME_REGEX.test(cleanTime)) {
    return null;
  }

  const normalizedTime = cleanTime.length === 5 ? `${cleanTime}:00` : cleanTime;
  const iso = `${cleanDate}T${normalizedTime}+07:00`;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  // Pastikan komponen tanggal tidak rollover (mis. 2027-02-31)
  const wibCheck = new Date(parsed.getTime() + 7 * 60 * 60 * 1000);
  const y = wibCheck.getUTCFullYear();
  const m = String(wibCheck.getUTCMonth() + 1).padStart(2, "0");
  const d = String(wibCheck.getUTCDate()).padStart(2, "0");
  if (`${y}-${m}-${d}` !== cleanDate) {
    return null;
  }

  return parsed;
}

export function parseInstant(value?: string | null): Date | null {
  if (!value || !value.trim()) return null;
  const parsed = new Date(value.trim());
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function containsPrivateMeetingUrl(text?: string | null): boolean {
  if (!text) return false;
  return PRIVATE_MEETING_URL_PATTERNS.some((pattern) => pattern.test(text));
}

export function getTicketPriceError(ticket: TicketTypeInput, globalFeeSettings?: GlobalPaymentFeeSettings) {
  if (!Number.isSafeInteger(ticket.price) || ticket.price < 0) {
    return "Harga harus berupa rupiah bulat dan tidak negatif.";
  }
  const { feeAmount } = calculateDynamicFee(ticket.price, globalFeeSettings, ticket);
  return ticketAmountFits(ticket.price, feeAmount)
    ? null
    : "Harga beserta biaya admin maksimal Rp 2.147.483.647.";
}

export function validatePublication(
  input: PublicationValidationInput,
  now: Date = new Date(),
  globalFeeSettings?: GlobalPaymentFeeSettings
): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!input.title?.trim()) {
    errors.push({ field: "title", message: "Judul acara wajib diisi." });
  }

  const slug = input.slug?.trim() || "";
  if (!slug) {
    errors.push({ field: "slug", message: "Slug URL wajib diisi." });
  } else if (!SLUG_REGEX.test(slug)) {
    errors.push({
      field: "slug",
      message: "Slug hanya boleh huruf kecil, angka, dan tanda hubung (-).",
    });
  }

  if (input.delivery_mode !== "offline" && input.delivery_mode !== "online") {
    errors.push({
      field: "delivery_mode",
      message: "Moda acara harus Offline atau Online.",
    });
  }

  // Validasi jadwal dalam Asia/Jakarta (WIB)
  const startInstant = parseJakartaDateTime(input.event_date, input.start_time);
  if (!input.event_date?.trim() || !DATE_REGEX.test(input.event_date.trim())) {
    errors.push({ field: "event_date", message: "Tanggal acara tidak valid." });
  }
  if (!input.start_time?.trim() || !startInstant) {
    errors.push({ field: "start_time", message: "Jam mulai acara (WIB) tidak valid." });
  }

  let endInstant: Date | null = null;
  if (input.end_time && input.end_time !== "selesai") {
    endInstant = parseJakartaDateTime(input.event_date, input.end_time);
    if (!endInstant) {
      errors.push({ field: "end_time", message: "Jam selesai acara (WIB) tidak valid." });
    } else if (startInstant && endInstant.getTime() <= startInstant.getTime()) {
      errors.push({
        field: "end_time",
        message: "Jam selesai harus lebih lambat dari jam mulai (WIB).",
      });
    }
  }

  if (startInstant && startInstant.getTime() <= now.getTime()) {
    errors.push({
      field: "event_date",
      message: "Jadwal mulai acara harus berada di masa mendatang (WIB).",
    });
  }

  // Periode pendaftaran (disimpan sebagai instan UTC)
  const opensAt = parseInstant(input.registration_opens_at);
  const closesAt = parseInstant(input.registration_closes_at);

  if (input.registration_opens_at && !opensAt) {
    errors.push({
      field: "registration_opens_at",
      message: "Waktu buka pendaftaran tidak valid.",
    });
  }
  if (input.registration_closes_at && !closesAt) {
    errors.push({
      field: "registration_closes_at",
      message: "Waktu tutup pendaftaran tidak valid.",
    });
  }
  if (opensAt && closesAt && closesAt.getTime() <= opensAt.getTime()) {
    errors.push({
      field: "registration_closes_at",
      message: "Waktu tutup pendaftaran harus setelah waktu buka pendaftaran.",
    });
  }
  const eventCutoff = endInstant || startInstant;
  if (closesAt && eventCutoff && closesAt.getTime() > eventCutoff.getTime()) {
    errors.push({
      field: "registration_closes_at",
      message: "Waktu tutup pendaftaran tidak boleh melewati jadwal acara.",
    });
  }

  // Lokasi / platform publik & pencegahan kebocoran tautan privat
  if (!input.location?.trim()) {
    errors.push({
      field: "location",
      message:
        input.delivery_mode === "online"
          ? "Nama platform publik (mis. Zoom, Google Meet) wajib diisi."
          : "Lokasi / venue wajib diisi.",
    });
  } else if (containsPrivateMeetingUrl(input.location)) {
    errors.push({
      field: "location",
      message:
        "Lokasi publik tidak boleh berisi tautan rapat privat. Simpan tautan di bagian Akses Privat.",
    });
  }

  if (containsPrivateMeetingUrl(input.summary)) {
    errors.push({
      field: "summary",
      message: "Ringkasan publik tidak boleh berisi tautan rapat privat.",
    });
  }
  if (containsPrivateMeetingUrl(input.full_description)) {
    errors.push({
      field: "full_description",
      message: "Uraian publik tidak boleh berisi tautan rapat privat.",
    });
  }
  if (containsPrivateMeetingUrl(input.location_instructions)) {
    errors.push({
      field: "location_instructions",
      message: "Petunjuk lokasi publik tidak boleh berisi tautan rapat privat.",
    });
  }

  // Konten publik wajib untuk terbit
  if (!input.poster_url?.trim()) {
    errors.push({ field: "poster_url", message: "Poster acara wajib diisi sebelum terbit." });
  }
  if (input.poster_url?.trim() && !input.poster_alt?.trim()) {
    errors.push({
      field: "poster_alt",
      message: "Teks alternatif (alt) poster wajib diisi untuk aksesibilitas.",
    });
  }
  if (!input.summary?.trim()) {
    errors.push({ field: "summary", message: "Ringkasan acara wajib diisi sebelum terbit." });
  }
  if (!input.support_contact?.trim()) {
    errors.push({
      field: "support_contact",
      message: "Kontak bantuan wajib diisi sebelum terbit.",
    });
  }
  if (!input.refund_policy?.trim()) {
    errors.push({
      field: "refund_policy",
      message: "Kebijakan batal/refund wajib diisi sebelum terbit.",
    });
  }

  // Akses privat wajib untuk kelas online
  if (input.delivery_mode === "online") {
    const hasMeetingUrl = Boolean(input.private_access?.meeting_url?.trim());
    const hasInstructions = Boolean(input.private_access?.access_instructions?.trim());
    if (!hasMeetingUrl && !hasInstructions) {
      errors.push({
        field: "private_access",
        message: "Kelas online wajib mengisi tautan rapat atau instruksi akses privat.",
      });
    }
  }

  // Validasi pembicara (bila diisi)
  (input.speakers || []).forEach((speaker, idx) => {
    if (!speaker.name?.trim()) {
      errors.push({
        field: `speakers.${idx}.name`,
        message: `Nama pembicara #${idx + 1} wajib diisi.`,
      });
    }
    if (!speaker.role?.trim()) {
      errors.push({
        field: `speakers.${idx}.role`,
        message: `Peran pembicara #${idx + 1} wajib diisi.`,
      });
    }
  });

  // Validasi kapasitas & kategori tiket
  if (!Number.isInteger(input.capacity) || input.capacity <= 0) {
    errors.push({
      field: "capacity",
      message: "Kapasitas acara harus bilangan bulat positif.",
    });
  }

  const activeTickets = (input.ticket_types || []).filter((t) => !t.archived_at);
  if (activeTickets.length === 0) {
    errors.push({
      field: "ticket_types",
      message: "Minimal harus ada satu kategori tiket aktif.",
    });
  }

  let totalTicketQuota = 0;
  activeTickets.forEach((ticket, idx) => {
    if (!ticket.name?.trim()) {
      errors.push({
        field: `ticket_types.${idx}.name`,
        message: `Nama kategori tiket #${idx + 1} wajib diisi.`,
      });
    }
    const priceError = getTicketPriceError(ticket, globalFeeSettings);
    if (priceError) {
      errors.push({
        field: `ticket_types.${idx}.price`,
        message: `Tiket "${ticket.name || idx + 1}": ${priceError}`,
      });
    }
    if (!Number.isInteger(ticket.quota) || ticket.quota <= 0) {
      errors.push({
        field: `ticket_types.${idx}.quota`,
        message: `Kuota tiket "${ticket.name || idx + 1}" harus lebih dari 0.`,
      });
    } else {
      totalTicketQuota += ticket.quota;
    }

    const tStart = parseInstant(ticket.sales_start_at);
    const tEnd = parseInstant(ticket.sales_end_at);
    if (ticket.sales_start_at && !tStart) {
      errors.push({
        field: `ticket_types.${idx}.sales_start_at`,
        message: `Waktu mulai jual tiket "${ticket.name || idx + 1}" tidak valid.`,
      });
    }
    if (ticket.sales_end_at && !tEnd) {
      errors.push({
        field: `ticket_types.${idx}.sales_end_at`,
        message: `Waktu akhir jual tiket "${ticket.name || idx + 1}" tidak valid.`,
      });
    }
    if (tStart && tEnd && tEnd.getTime() <= tStart.getTime()) {
      errors.push({
        field: `ticket_types.${idx}.sales_end_at`,
        message: `Waktu akhir jual tiket "${ticket.name || idx + 1}" harus setelah waktu mulai.`,
      });
    }
  });

  if (
    Number.isInteger(input.capacity) &&
    input.capacity > 0 &&
    totalTicketQuota > input.capacity
  ) {
    errors.push({
      field: "ticket_types",
      message: `Total kuota seluruh kategori (${totalTicketQuota}) melebihi kapasitas acara (${input.capacity}).`,
    });
  }

  return errors;
}

export function formatWibSchedule(
  eventDate: string,
  startTime: string,
  endTime?: string | null
): string {
  const dateObj = new Date(`${eventDate}T00:00:00+07:00`);
  const formattedDate = Number.isNaN(dateObj.getTime())
    ? eventDate
    : dateObj.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      });

  const start = startTime ? startTime.slice(0, 5) : "";
  const end = endTime && endTime !== "selesai" ? endTime.slice(0, 5) : null;
  const timePart = start ? `${start}${end ? `–${end}` : "–Selesai"} WIB` : "";

  return timePart ? `${formattedDate} · ${timePart}` : formattedDate;
}
