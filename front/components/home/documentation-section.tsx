import { Container } from "@/components/layout/container";
import Image from "next/image";
import { academyRequest } from "@/lib/server/academy-api";
import { DocumentationGallery } from "./documentation-gallery";
import { SectionIntro } from "./section-intro";

export async function DocumentationSection() {
  let gallery: { id: number; asset_url: string; alt_text: string; caption: string | null }[] = [];
  try {
    const rows = await academyRequest("gallery?select=id,asset_url,alt_text,caption&order=sort_order,id");
    if (Array.isArray(rows)) gallery = rows;
  } catch { /* Preview remains available when the catalog is offline. */ }
  return (
    <section id="dokumentasi" className="section" aria-labelledby="dokumentasi-title">
      <Container className="max-w-5xl">
        <SectionIntro
          description={gallery.length ? "Dokumentasi kelas yang telah mendapat izin publikasi." : "Foto Pexels berikut hanya menggambarkan situasi latihan. Dokumentasi kelas Albana akan ditampilkan setelah aset dan izin publikasi tersedia."}
          eyebrow="Gambaran kelas"
          title="Kenali ritme latihan lewat gambaran berikut"
          titleId="dokumentasi-title"
        />

        {gallery.length ? <div className="mt-8 grid gap-6 sm:grid-cols-2">{gallery.map((item) => <figure className="border border-rule bg-card" key={item.id}>
          <Image alt={item.alt_text} className="aspect-[4/3] w-full object-cover" height={600} src={item.asset_url} unoptimized width={800} />
          {item.caption ? <figcaption className="p-4 text-sm text-muted">{item.caption}</figcaption> : null}
        </figure>)}</div> : <DocumentationGallery />}
      </Container>
    </section>
  );
}
