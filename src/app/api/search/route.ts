import type { NextRequest } from "next/server";
import { searchAll } from "@/lib/data";
import { parseQuery, toQuickSearchResponse } from "@/lib/quick-search";

export async function GET(request: NextRequest) {
  const query = parseQuery(request.nextUrl.searchParams.get("q"));
  return Response.json(toQuickSearchResponse(await searchAll(query)));
}
