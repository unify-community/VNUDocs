import { api } from "@/lib/server/http";
import { removeUserAvatar } from "@/modules/admin/admin.service";
type UserContext = { params: Promise<{ id: string }> };
export const DELETE = api(async (req, ctx: UserContext) => {
  await removeUserAvatar(req, (await ctx.params).id);
  return new Response(null, { status: 204 });
});
