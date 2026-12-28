import type { MetadataRoute } from "next";
import { getCourses, getPublishedDocumentDates } from "@/lib/data";
import { listPublicPages } from "@/lib/public-pages";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, documents] = await Promise.all([
    getCourses(),
    getPublishedDocumentDates(),
  ]);
  return listPublicPages(courses, documents).map(({ path, updatedAt }) => ({
    url: new URL(path, siteUrl).href,
    lastModified: updatedAt ?? undefined,
  }));
}
