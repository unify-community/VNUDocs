import { z } from "zod";
import { api } from "@/lib/server/http";
import { removeUserAvatar } from "@/modules/admin/admin.service";
type UserContext = { params: Promise<{ id: string }> };
export const DELETE = api(async (req, ctx: UserContext) => {
  const id = z
    .string()
    .min(1)
    .max(100)
    .parse((await ctx.params).id);
  await removeUserAvatar(req, id);
  return new Response(null, { status: 204 });
});
