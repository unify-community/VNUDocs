import type { NextRequest } from "next/server";
import { searchAll } from "@/lib/data";
import {
  MAX_RESULTS_PER_GROUP,
  parseQuery,
  toQuickSearchResponse,
} from "@/lib/quick-search";

export async function GET(request: NextRequest) {
  const query = parseQuery(request.nextUrl.searchParams.get("q"));
  return Response.json(
    toQuickSearchResponse(
      await searchAll(query, { limit: MAX_RESULTS_PER_GROUP }),
    ),
  );
}
