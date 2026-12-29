import { member } from "@/modules/user/user.service";
import { findDocuments } from "./search.repository";
import type { SearchQuery } from "./search.types";
import { readCatalog } from "./catalog";
import { listRequestCounts } from "./search.repository";
export async function listCourses() {
  const [courses, counts] = await Promise.all([
    readCatalog(),
    listRequestCounts(),
  ]);
  const bySlug = new Map(counts.map((r) => [r.slug, r.count]));
  return courses.map((course) => ({
    ...course,
    requestCount: bySlug.get(course.slug) ?? 0,
  }));
}
export async function search(req: Request, query: SearchQuery) {
  if (query.status === "pending") await member(req, "admin");
  return findDocuments(query);
}
