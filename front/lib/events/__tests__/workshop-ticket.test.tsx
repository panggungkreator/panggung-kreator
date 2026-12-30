import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { WorkshopTicket } from "@/components/WorkshopTicket";
import { isActiveTicket, type WorkshopTicketData } from "../workshop-ticket";

const data: WorkshopTicketData = {
  eventTitle: "Workshop",
  posterUrl: null,
  posterAlt: "Poster workshop",
  scheduleWib: "Jumat, 19:00 WIB",
  locationLabel: "Bandung",
  participantName: "Rina",
  ticketName: "Umum",
  ticketCode: "TKT-99887766",
};

it("renders a sample without exposing a valid code", () => {
  const html = renderToStaticMarkup(<WorkshopTicket preview data={{ ...data, eventTitle: "Lokakarya ".repeat(20) }} />);
  expect(html).toContain("CONTOH");
  expect(html).toContain("Contoh Peserta");
  expect(html).not.toContain("TKT-99887766");
  expect(html).toContain("<svg");
  expect(html).not.toContain('src=""');
});

it("requires a confirmed registration and a granted ticket", () => {
  for (const status of ["free", "paid"]) {
    expect(isActiveTicket(status, "confirmed", "granted", "published", data.ticketCode)).toBe(true);
    expect(isActiveTicket(status, "confirmed", "granted", "closed", data.ticketCode)).toBe(true);
  }
  expect(isActiveTicket("refunded", "confirmed", "granted", "published", data.ticketCode)).toBe(false);
  expect(isActiveTicket("paid", "pending", "granted", "published", data.ticketCode)).toBe(false);
  expect(isActiveTicket("paid", "confirmed", "revoked", "published", data.ticketCode)).toBe(false);
  expect(isActiveTicket("paid", "confirmed", "granted", "cancelled", data.ticketCode)).toBe(false);
  expect(isActiveTicket("paid", "confirmed", "granted", "published", "CONTOH")).toBe(false);
  expect(isActiveTicket("paid", "confirmed", "granted", "published", "TKT-99887766\n")).toBe(false);
});
