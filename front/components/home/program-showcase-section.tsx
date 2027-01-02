import { Suspense } from "react";
import { Container } from "@/components/layout/container";
import { RetryButton } from "@/components/ui/retry-button";
import { readProgramShowcase } from "@/lib/server/program-showcase";
import { ProgramCardView } from "./program-card";
import { SectionIntro } from "./section-intro";

function ShowcaseSkeleton() {
  return (
    <div aria-hidden="true" className="mt-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {[0, 1].map((index) => (
          <div key={index} className="min-w-0 flex-1 overflow-hidden rounded-panel border border-rule bg-card">
            <div className="p-6 md:p-8">
              <div className="h-3 w-20 bg-surface" />
              <div className="h-8 w-2/3 max-w-[24rem] bg-surface" />
              <div className="mt-4 h-4 w-full max-w-[36rem] bg-surface" />
            </div>
            <div className="border-t border-rule p-6 md:p-8">
              <div className="h-3 w-24 bg-surface" />
              <div className="mt-4 h-4 w-4/5 bg-surface" />
              <div className="mt-3 h-4 w-3/5 bg-surface" />
              <div className="mt-3 h-4 w-2/3 bg-surface" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

async function ProgramShowcaseContent() {
  const showcase = await readProgramShowcase();

  if (showcase.status === "failed") {
    return (
      <div className="mt-8 rounded-panel border border-rule bg-card p-6 md:p-8">
        <p className="font-semibold">Program belum bisa dimuat.</p>
        <p className="mt-2 max-w-[42em] text-muted">
          Data program dan jadwal sedang tidak tersedia. Coba muat ulang sebentar lagi.
        </p>
        <RetryButton />
      </div>
    );
  }

  if (showcase.cards.length === 0) {
    return (
      <p className="mt-8 max-w-[42em] text-muted">
        Program belum tersedia. Jadwal kelas berikutnya akan diumumkan di sini.
      </p>
    );
  }

  return (
    <div className="mt-8 flex flex-col gap-6 lg:flex-row lg:items-start">
      {showcase.cards.map((card, index) => (
        <ProgramCardView key={card.slug} card={card} index={index} />
      ))}
    </div>
  );
}

export function ProgramShowcaseSection() {
  return (
    <section
      id="program-pilihan"
      className="section"
      aria-labelledby="program-pilihan-title"
    >
      <Container className="max-w-5xl" id="jadwal">
        <SectionIntro
          description="Bandingkan fokus latihan, materi, dan jadwal yang tersedia sebelum menentukan program."
          eyebrow="Pilih langkahmu"
          title="Mulai dari program yang paling dekat dengan tujuanmu"
          titleId="program-pilihan-title"
        />
        <Suspense fallback={<ShowcaseSkeleton />}>
          <ProgramShowcaseContent />
        </Suspense>
      </Container>
    </section>
  );
}
