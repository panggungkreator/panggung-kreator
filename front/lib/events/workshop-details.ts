export interface WorkshopCoordinates {
  latitude: number;
  longitude: number;
}

export type WorkshopPaymentMode = "mayar" | "manual";

export interface WorkshopDetails {
  coordinates?: WorkshopCoordinates | null;
  summaryHtml?: string | null;
  descriptionHtml?: string | null;
  locationHtml?: string | null;
  singleDescription?: boolean;
  locationTbd?: boolean;
  unlimitedQuota?: boolean;
  noSpeaker?: boolean;
  paymentMode?: WorkshopPaymentMode;
  priceTbd?: boolean;
  manualContactName?: string | null;
  manualContactWhatsapp?: string | null;
}

export const UNLIMITED_QUOTA_SENTINEL = 9999;

export const DEFAULT_LOCATION_TBD_TEXT =
  "Akan diinfokan kepada peserta yang sudah mendaftar";

export const LOCATION_TBD_PRESETS = [
  DEFAULT_LOCATION_TBD_TEXT,
  "Kota Bandung (lokasi menyusul)",
  "Segera diumumkan",
] as const;

export function buildWhatsappRegistrationUrl(
  rawPhone: string,
  eventTitle: string
): string | null {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length < 7) return null;
  const intl = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62")
      ? digits
      : `62${digits}`;
  const text = encodeURIComponent(
    `Halo kak saya .......... Ingin bertanya seputar Kelas ${eventTitle}`
  );
  return `https://wa.me/${intl}?text=${text}`;
}

export function formatTicketInput(raw: string, caret: number) {
  const digits = raw.replace(/\D/g, "");
  const price = Number(digits);
  if (!/^(?:Rp\s*)?(?:\d+|\d{1,3}(?:\.\d{3})+)?$/i.test(raw.trim()) ||
      !Number.isSafeInteger(price)) {
    return { display: raw, caret, price: NaN };
  }

  const display = digits ? price.toLocaleString("id-ID") : "";
  const digitsOnRight = raw.slice(caret).replace(/\D/g, "").length;
  let position = display.length;
  let remaining = digitsOnRight;
  while (position > 0 && remaining > 0) {
    position--;
    if (display[position] !== ".") remaining--;
  }
  if (display[position - 1] === ".") position--;
  return { display, caret: position, price };
}

export function ticketAmountFits(price: number, fee: number) {
  return Number.isSafeInteger(price) && price >= 0 &&
    Number.isSafeInteger(fee) && fee >= 0 && price + fee <= 2_147_483_647;
}

export function googleMapsUrl(coordinates?: WorkshopCoordinates | null) {
  if (!coordinates) return null;
  const { latitude, longitude } = coordinates;
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180) return null;
  return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
}

export function parseMapPoint(raw: string): WorkshopCoordinates | null {
  const parts = raw.split(",").map((part) => part.trim());
  if (parts.length !== 2 || !parts.every((part) => /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(part))) {
    return null;
  }
  const [latitude, longitude] = parts.map(Number);
  const point = { latitude, longitude };
  return googleMapsUrl(point) ? point : null;
}

export function safeWorkshopHtml(html: unknown) {
  if (typeof html !== "string" || !html) return null;
  // Allow plain formatting tags and the numeric starting value on an ordered list.
  return html.split(/(<\/?(?:b|i|strong|em|s|code|div|p|h2|h3|blockquote|ul|ol|li|br|hr)>|<ol start="\d+">)/gi).map(
    (part, index) => index % 2 ? part : part.replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  ).join("");
}

export function mergeWorkshopText(summary: string, detail: string, formats?: WorkshopDetails) {
  const intro = summary.trim();
  const body = detail.trim();
  const introHtml = safeWorkshopHtml(formats?.summaryHtml);
  const bodyHtml = safeWorkshopHtml(formats?.descriptionHtml);
  if (formats?.singleDescription && body) return { text: body, html: bodyHtml };
  if (!intro) return { text: body, html: bodyHtml };
  if (!body || intro === body) return { text: intro, html: bodyHtml && body ? bodyHtml : introHtml };
  const text = `${intro}\n\n${body}`;
  if (!introHtml && !bodyHtml) return { text, html: null };
  const plainBlock = (value: string) => value.split(/\r?\n/).map((line) =>
    `<p>${line.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</p>`
  ).join("");
  return { text, html: (introHtml ?? plainBlock(intro)) + (bodyHtml ?? plainBlock(body)) };
}

export function workshopExcerpt(text: string) {
  const characters = [...text.trim().replace(/\s+/g, " ")];
  return characters.length <= 160 ? characters.join("") : `${characters.slice(0, 159).join("").trimEnd()}…`;
}
