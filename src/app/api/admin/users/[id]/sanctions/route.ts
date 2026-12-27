import { api } from "@/lib/server/http";
import {
  userSanctionHistory,
  sanctionUser,
} from "@/modules/admin/admin.service";
type UserContext = { params: Promise<{ id: string }> };
export const GET = api(async (req, ctx: UserContext) =>
  Response.json(await userSanctionHistory(req, (await ctx.params).id), {
    headers: { "Cache-Control": "private, no-store" },
  }),
);
export const POST = api(async (req, ctx: UserContext) =>
  Response.json(await sanctionUser(req, (await ctx.params).id), {
    status: 201,
  }),
);
