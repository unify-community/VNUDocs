import { resetCourseSnapshot } from "@/lib/server/catalog-window";
import { revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/modules/search/catalog";
import { api } from "@/lib/server/http";
import { editCourse } from "@/modules/admin/admin.service";
type CourseContext = { params: Promise<{ slug: string }> };
export const PATCH = api(async (req, ctx: CourseContext) => {
  const result = await editCourse(req, (await ctx.params).slug);
  resetCourseSnapshot();
  revalidateTag(CATALOG_TAG, { expire: 0 });
  return Response.json(result);
});
