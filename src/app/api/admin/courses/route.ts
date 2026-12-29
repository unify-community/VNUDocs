import { resetCourseSnapshot } from "@/lib/server/catalog-window";
import { revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/modules/search/catalog";
import { api } from "@/lib/server/http";
import { addCourse } from "@/modules/admin/admin.service";
export const POST = api(async (req) => {
  const result = await addCourse(req);
  resetCourseSnapshot();
  revalidateTag(CATALOG_TAG, { expire: 0 });
  return Response.json(result, { status: 201 });
});
