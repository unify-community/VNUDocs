import { limitReads } from "@/lib/server/caller";
import { api, docId, Failure, type DocContext } from "@/lib/server/http";
import { publishedDetail } from "@/modules/search/search.repository";
import {
  review,
  removeDocument,
} from "@/modules/moderation/moderation.service";
export const GET = api(async (req, ctx: DocContext) => {
  await limitReads(req, "document");
  const doc = await publishedDetail(await docId(ctx));
  if (!doc) throw new Failure(404, "DOCUMENT");
  return Response.json(doc, { headers: { "Cache-Control": "no-store" } });
});
export const PATCH = api(async (req, ctx: DocContext) =>
  Response.json(await review(req, await docId(ctx))),
);
export const DELETE = api(async (req, ctx: DocContext) => {
  await removeDocument(req, await docId(ctx));
  return new Response(null, { status: 204 });
});
