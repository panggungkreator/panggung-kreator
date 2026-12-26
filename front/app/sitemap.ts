import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";
import { listPublicEventSlugsForSitemap } from "@/lib/events/public-catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPaths = ["/", "/tentang", "/acara", "/galeri", "/kolaborasi"];
  const eventSlugs = await listPublicEventSlugsForSitemap();
  const eventPaths = eventSlugs.map((slug) => `/acara/${slug}`);

  return [...staticPaths, ...eventPaths].map((path) => ({
    url: new URL(path, siteUrl).href,
  }));
}
