export interface WorkshopTicketData {
  eventTitle: string;
  posterUrl: string | null;
  posterAlt: string;
  scheduleWib: string;
  locationLabel: string;
  participantName: string;
  ticketName: string;
  ticketCode: string;
}

export const WORKSHOP_SAMPLE_CODE = "CONTOH";

export function isWorkshopTicketCode(code: unknown): code is string {
  return typeof code === "string" && code.length === 12 && /^TKT-[0-9A-F]{8}$/.test(code);
}

export function isActiveTicket(
  order: string | undefined,
  registration: string | undefined,
  entitlement: string | undefined,
  event: string | undefined,
  code: string | null | undefined,
): code is string {
  return (order === "paid" || order === "free") &&
    registration === "confirmed" && entitlement === "granted" &&
    (event === "published" || event === "closed") && isWorkshopTicketCode(code);
}
