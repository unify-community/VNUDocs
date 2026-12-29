import { cacheLife, cacheTag } from "next/cache";
import { listCourses } from "./search.repository";
export const CATALOG_TAG = "course-catalog";
export async function readCatalog() {
  "use cache: remote";
  cacheLife({ stale: 60, revalidate: 3600, expire: 21600 });
  cacheTag(CATALOG_TAG);
  return listCourses();
}
