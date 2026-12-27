import { listPublicEventsWithStatus } from "@/lib/events/public-catalog";
import { publicPageMetadata } from "@/lib/seo";
import { EventAgenda } from "./EventAgenda";

export const metadata = publicPageMetadata(
  "/acara",
  "Agenda Workshop & Kelas",
  "Ikuti workshop tatap muka dan kelas online public speaking, content creation, dan pengembangan kreator bersama Panggung Kreator."
);

export const dynamic = "force-dynamic";

export default async function AcaraCatalogPage() {
  const catalog = await listPublicEventsWithStatus();
  return <EventAgenda catalog={catalog} now={new Date()} />;
}
