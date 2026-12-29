import { limitReads } from "@/lib/server/caller";
import { api } from "@/lib/server/http";
import { listCourses } from "@/modules/search/search.service";
export const GET = api(async (req) => {
  await limitReads(req, "courses");
  return Response.json(await listCourses());
});
