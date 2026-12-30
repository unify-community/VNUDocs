import { api } from "@/lib/server/http";
import { userDocuments } from "@/modules/admin/admin.service";
type UserContext = { params: Promise<{ id: string }> };
export const GET = api(async (req, ctx: UserContext) =>
  Response.json(await userDocuments(req, (await ctx.params).id), {
    headers: { "Cache-Control": "private, no-store" },
  }),
);
