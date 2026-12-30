import { z } from "zod";
import { api } from "@/lib/server/http";
import { getAvatarUrl } from "@/modules/user/user.service";
type UserContext = { params: Promise<{ id: string }> };
export const GET = api(async (_req, ctx: UserContext) => {
  const id = z
    .string()
    .min(1)
    .max(100)
    .parse((await ctx.params).id);
  const url = await getAvatarUrl(id);
  return new Response(null, {
    status: 307,
    headers: { Location: url, "Cache-Control": "private, max-age=60" },
  });
});
