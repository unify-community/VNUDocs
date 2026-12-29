import { limitReads } from "@/lib/server/caller";
import { api } from "@/lib/server/http";
import { leaderboard } from "@/modules/interaction/leaderboard";
export const GET = api(async (req) => {
  await limitReads(req, "leaderboard");
  return Response.json(await leaderboard(req), {
    headers: { "Cache-Control": "no-store" },
  });
});
