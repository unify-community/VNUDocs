import { api } from "@/lib/server/http";
import { editSchool } from "@/modules/admin/admin.service";
type SchoolContext = { params: Promise<{ code: string }> };
export const PATCH = api(async (req, ctx: SchoolContext) =>
  Response.json(await editSchool(req, (await ctx.params).code)),
);
