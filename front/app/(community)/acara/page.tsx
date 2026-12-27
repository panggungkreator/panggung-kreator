import { listPublicEventsWithStatus } from "@/lib/events/public-catalog";
import { getPublicPagesVisibilitySettingsAction } from "@/lib/actions/settings-actions";
import { PageUnavailableNotice } from "@/components/community/PageUnavailableNotice";
import { publicPageMetadata } from "@/lib/seo";
import { EventAgenda } from "./EventAgenda";

export const metadata = publicPageMetadata(
  "/acara",
  "Agenda Workshop & Kelas",
  "Ikuti workshop tatap muka dan kelas online public speaking, content creation, dan pengembangan kreator bersama Panggung Kreator."
);

export const dynamic = "force-dynamic";

export default async function AcaraCatalogPage() {
  const pageSettings = await getPublicPagesVisibilitySettingsAction();
  if (!pageSettings.page_acara_enabled) {
    return (
      <PageUnavailableNotice
        pageTitle="Acara"
        message={pageSettings.unavailable_message}
      />
    );
  }

  const catalog = await listPublicEventsWithStatus();
  return <EventAgenda catalog={catalog} now={new Date()} />;
}
