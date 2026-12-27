import type { NextRequest } from "next/server";
import { searchAll } from "@/lib/data";
import { MAX_QUERY_LENGTH, toQuickSearchResponse } from "@/lib/quick-search";

export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("q") ?? "")
    .trim()
    .slice(0, MAX_QUERY_LENGTH);
  return Response.json(toQuickSearchResponse(await searchAll(query)));
}
