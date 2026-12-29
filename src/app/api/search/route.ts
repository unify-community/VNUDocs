import { searchAll } from "@/lib/data";
import { api } from "@/lib/server/http";
import { toIpCaller } from "@/lib/server/caller";
import { rate } from "@/lib/server/rate-limit";
import {
  MAX_RESULTS_PER_GROUP,
  parseQuery,
  toQuickSearchResponse,
} from "@/lib/quick-search";

export const GET = api(async (request) => {
  const query = parseQuery(new URL(request.url).searchParams.get("q"));
  if (query !== "") await rate("search", toIpCaller(request), 60);
  return Response.json(
    toQuickSearchResponse(
      await searchAll(query, { limit: MAX_RESULTS_PER_GROUP }),
    ),
    { headers: { "Cache-Control": "no-store" } },
  );
});
