import { api } from "@/lib/server/http";
import { editCourse } from "@/modules/admin/admin.service";
type CourseContext = { params: Promise<{ slug: string }> };
export const PATCH = api(async (req, ctx: CourseContext) =>
  Response.json(await editCourse(req, (await ctx.params).slug)),
);
