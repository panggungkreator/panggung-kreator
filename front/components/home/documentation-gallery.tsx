"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

// Preview photos from Pexels (free license), not Albana documentation.
// shortcut: stock previews, replace with approved class photos before publish.
const moments = [
  {
    src: "/images/preview/praktik-berbicara.jpg",
    alt: "Peserta memegang mikrofon dan berbicara di depan kelompok.",
    caption: "Praktik berbicara",
    width: 1200,
    height: 675,
    span: "col-span-2 row-span-2",
  },
  {
    src: "/images/preview/simulasi-panggung.jpg",
    alt: "Pembicara membawakan materi dengan mikrofon di atas panggung.",
    caption: "Simulasi panggung",
    width: 1200,
    height: 800,
    span: "",
  },
  {
    src: "/images/preview/diskusi-kelompok.jpg",
    alt: "Sekelompok orang berdiskusi di sekitar meja.",
    caption: "Diskusi kelompok",
    width: 1200,
    height: 800,
    span: "",
  },
  {
    src: "/images/preview/umpan-balik-trainer.jpg",
    alt: "Dua orang berbincang dalam sesi umpan balik.",
    caption: "Umpan balik trainer",
    width: 1200,
    height: 800,
    span: "",
  },
  {
    src: "/images/preview/latihan-mc.jpg",
    alt: "Perempuan memegang mikrofon di depan audiens.",
    caption: "Latihan MC",
    width: 1200,
    height: 800,
    span: "",
  },
  {
    src: "/images/preview/suasana-kelas.jpg",
    alt: "Peserta duduk dan menyimak sesi pelatihan.",
    caption: "Suasana kelas",
    width: 1200,
    height: 800,
    span: "col-span-2 md:col-span-4",
  },
] as const;

type Moment = (typeof moments)[number];

export function DocumentationGallery() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [selectedMoment, setSelectedMoment] = useState<Moment | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selectedMoment && !dialog.open) dialog.showModal();
    if (!selectedMoment && dialog.open) dialog.close();
  }, [selectedMoment]);

  return (
    <>
      <ul className="mt-6 grid list-none auto-rows-[9rem] grid-cols-2 gap-3 sm:auto-rows-[11rem] md:grid-cols-4 md:gap-4 lg:auto-rows-[13rem]">
        {moments.map((moment) => (
          <li key={moment.src} className={`min-w-0 ${moment.span}`}>
            <figure className="flex h-full flex-col">
              <button
                type="button"
                aria-label={`Perbesar foto: ${moment.caption}`}
                aria-haspopup="dialog"
                className="group relative min-h-0 flex-1 cursor-pointer overflow-hidden bg-panel-soft"
                onClick={(event) => {
                  triggerRef.current = event.currentTarget;
                  setSelectedMoment(moment);
                }}
              >
                <Image
                  src={moment.src}
                  alt={moment.alt}
                  fill
                  sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 34vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.03] group-focus-visible:scale-[1.03]"
                />
              </button>
            </figure>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        aria-labelledby="documentation-dialog-title"
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(72rem,calc(100vw-2rem))] overflow-y-auto border border-rule bg-card p-0 text-ink backdrop:bg-ink/70"
        onClick={(event) => {
          if (event.target === dialogRef.current) setSelectedMoment(null);
        }}
        onClose={() => {
          setSelectedMoment(null);
          triggerRef.current?.focus();
        }}
      >
        {selectedMoment ? (
          <div>
            <div className="relative">
              <Image
                src={selectedMoment.src}
                alt={selectedMoment.alt}
                width={selectedMoment.width}
                height={selectedMoment.height}
                sizes="(max-width: 767px) 100vw, 72rem"
                className="h-auto w-full"
              />
              <button
                type="button"
                aria-label="Tutup"
                className="absolute top-3 right-3 flex size-11 cursor-pointer items-center justify-center bg-canvas text-2xl leading-none text-ink hover:text-accent"
                onClick={() => setSelectedMoment(null)}
              >
                ×
              </button>
            </div>
            <div className="border-t border-rule p-4 md:p-5">
              <h3
                id="documentation-dialog-title"
                className="flex items-center gap-2 font-semibold"
              >
                <span aria-hidden="true" className="size-1.5 shrink-0 bg-accent" />
                {selectedMoment.caption}
              </h3>
              <p className="mt-1 text-sm text-muted">
                Foto contoh dari Pexels, bukan dokumentasi kegiatan Albana.
              </p>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
