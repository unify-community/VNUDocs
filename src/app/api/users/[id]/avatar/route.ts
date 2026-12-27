import { api } from "@/lib/server/http";
import { getAvatarUrl } from "@/modules/user/user.service";
type UserContext = { params: Promise<{ id: string }> };
export const GET = api(async (_req, ctx: UserContext) => {
  const url = await getAvatarUrl((await ctx.params).id);
  return new Response(null, {
    status: 307,
    headers: { Location: url, "Cache-Control": "private, max-age=60" },
  });
});
