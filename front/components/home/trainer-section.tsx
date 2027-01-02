import { Container } from "@/components/layout/container";
import { TrainerGallery } from "./trainer-gallery";
import { academyRequest } from "@/lib/server/academy-api";

export async function TrainerSection() {
  let trainers: { slug: string; name: string; role: string; bio?: string; photo_url?: string }[] = [];
  try {
    const rows = await academyRequest("trainers?select=slug,name,role,bio,photo_url&order=name");
    if (Array.isArray(rows)) trainers = rows;
  } catch { /* Keep an empty state when the catalog is unavailable. */ }
  return (
    <section
      id="trainer"
      className="section"
      aria-labelledby="trainer-title"
    >
      <Container className="max-w-7xl">
        <p className="eyebrow">Pendamping latihan</p>
        <h2
          id="trainer-title"
          className="mt-3 max-w-[24ch] text-[2rem] leading-[1.05] font-semibold tracking-[-0.045em] text-balance md:text-[2.5rem] lg:text-[3rem]"
        >
          Temui praktisi yang mendampingi proses belajarmu
        </h2>
        <p className="mt-3 max-w-[42em] leading-[1.6] text-muted">
          Setiap trainer hadir sesuai kebutuhan program. Buka profil untuk melihat informasi yang sudah tersedia.
        </p>

        {trainers.length ? <TrainerGallery trainers={trainers.map((trainer) => ({ slug: trainer.slug, name: trainer.name, role: trainer.role, bio: trainer.bio, image: trainer.photo_url }))} /> : <p className="mt-8 text-muted">Profil trainer belum tersedia.</p>}

      </Container>
    </section>
  );
}
