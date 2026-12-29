import { PUBLIC_SITE_URL } from "@/lib/utils/url";
import type { Metadata } from "next";

export const siteName = "Panggung Kreator";
export const siteUrl = PUBLIC_SITE_URL;
export const siteDescription =
  "Komunitas public speaking, content creation, dan personal branding di Bandung. Latihan langsung lewat Open Mic, kelas, dan kegiatan komunitas.";
export const siteTitle = "Panggung Kreator | Komunitas Public Speaking Bandung";
export const siteLogo = "/icon.png";
export const siteImage = "/assets/panggung-kreator-social.jpg";

export function publicPageMetadata(path: string, title: string, description: string): Metadata {
  const fullTitle = path === "/" ? title : `${title} | ${siteName}`;

  return {
    title: { absolute: fullTitle },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "id_ID",
      siteName,
      title: fullTitle,
      description,
      url: path,
      images: [{
        url: siteImage,
        width: 1200,
        height: 630,
        alt: "Logo Panggung Kreator",
      }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [siteImage],
    },
  };
}
