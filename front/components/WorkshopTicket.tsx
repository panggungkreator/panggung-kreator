"use client";

import React from "react";
import Image from "next/image";
import { QRCodeSVG } from "qrcode.react";
import { WORKSHOP_SAMPLE_CODE, type WorkshopTicketData } from "@/lib/events/workshop-ticket";

function TicketDivider() {
  return (
    <div aria-hidden="true" className="relative flex items-center px-5">
      <span className="absolute -left-2 size-4 rounded-full bg-blue-800" />
      <span className="w-full border-t border-dashed border-zinc-300" />
      <span className="absolute -right-2 size-4 rounded-full bg-blue-800" />
    </div>
  );
}

export function WorkshopTicket({ data, preview }: { data: WorkshopTicketData; preview: boolean }) {
  const code = preview ? WORKSHOP_SAMPLE_CODE : data.ticketCode;
  return (
    <div className="rounded-3xl bg-blue-800 p-3 sm:p-5">
      <article aria-label="Tiket Panggung Kreator" className="mx-auto max-w-[380px] overflow-hidden rounded-2xl bg-white text-zinc-900">
        <div className="space-y-3 p-4">
          <p className="text-xs font-bold text-blue-900">Panggung Kreator{preview && " · CONTOH"}</p>
          {data.posterUrl ? (
            <Image unoptimized src={data.posterUrl} alt={data.posterAlt} width={800} height={600}
              className="aspect-[4/3] w-full rounded-lg bg-zinc-100 object-contain" />
          ) : <p className="rounded-lg bg-zinc-100 p-4 text-center text-sm text-zinc-600">Belum ada poster</p>}
          <h2 className="break-words text-lg font-bold leading-snug [overflow-wrap:anywhere]">{data.eventTitle}</h2>
        </div>
        <TicketDivider />
        <dl className="grid grid-cols-2 gap-3 p-4 text-sm [overflow-wrap:anywhere]">
          <div className="col-span-2"><dt className="text-xs text-zinc-600">Jadwal</dt><dd>{data.scheduleWib}</dd></div>
          <div className="col-span-2"><dt className="text-xs text-zinc-600">Lokasi / platform</dt><dd>{data.locationLabel}</dd></div>
          <div><dt className="text-xs text-zinc-600">Peserta</dt><dd>{preview ? "Contoh Peserta" : data.participantName}</dd></div>
          <div><dt className="text-xs text-zinc-600">Kategori</dt><dd>{data.ticketName}</dd></div>
        </dl>
        <TicketDivider />
        <div className="flex flex-col items-center gap-1 p-4">
          <QRCodeSVG value={code} size={192} level="M" marginSize={4} title="QR kode tiket" className="h-auto max-w-full" />
          <p className="break-all text-center font-mono text-sm font-bold">{code}</p>
        </div>
      </article>
    </div>
  );
}
