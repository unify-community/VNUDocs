import { member } from "@/modules/user/user.service";
import { findDocuments } from "./search.repository";
import type { SearchQuery } from "./search.types";
export { listCourses } from "./search.repository";
export async function search(req: Request, query: SearchQuery) {
  if (query.status === "pending") await member(req, "admin");
  return findDocuments(query);
}
