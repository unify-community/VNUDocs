import { limitReads } from "@/lib/server/caller";
import { api } from "@/lib/server/http";
import { searchSchema } from "@/modules/search/search.schema";
import { search } from "@/modules/search/search.service";
export const GET = api(async (req) => {
  await limitReads(req, "documents");
  const query = searchSchema.parse(
    Object.fromEntries(new URL(req.url).searchParams),
  );
  return Response.json(await search(req, query), {
    headers: { "Cache-Control": "no-store" },
  });
});
