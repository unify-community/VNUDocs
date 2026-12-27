import { api } from "@/lib/server/http";
import { leaderboard } from "@/modules/interaction/leaderboard";
export const GET = api(async (req) =>
  Response.json(await leaderboard(req), {
    headers: { "Cache-Control": "no-store" },
  }),
);
