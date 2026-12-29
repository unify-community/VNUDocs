import { limitReads } from "@/lib/server/caller";
import { api } from "@/lib/server/http";
import { documentRead } from "@/lib/server/document-read";
import { searchSchema } from "@/modules/search/search.schema";
import { search } from "@/modules/search/search.service";
export const GET = api(async (req) => {
  await documentRead("counter", () => limitReads(req, "documents"));
  const query = searchSchema.parse(
    Object.fromEntries(new URL(req.url).searchParams),
  );
  const rows = await documentRead("search", () => search(req, query));
  const shared =
    query.status === "published" &&
    !query.q &&
    !query.courseSlug &&
    query.offset === 0 &&
    !req.headers.has("cookie") &&
    !req.headers.has("authorization") &&
    rows.every((row) => row.uploaderId === null && !row.rejectionReason);
  return Response.json(rows, {
    headers: shared
      ? {
          "Cache-Control": "public, max-age=0, must-revalidate",
          "Vercel-CDN-Cache-Control": "public, s-maxage=10",
        }
      : { "Cache-Control": "private, no-store" },
  });
});
