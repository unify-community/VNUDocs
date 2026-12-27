import { api, docId, type DocContext } from "@/lib/server/http";
import {
  review,
  removeDocument,
} from "@/modules/moderation/moderation.service";
export const PATCH = api(async (req, ctx: DocContext) =>
  Response.json(await review(req, await docId(ctx))),
);
export const DELETE = api(async (req, ctx: DocContext) => {
  await removeDocument(req, await docId(ctx));
  return new Response(null, { status: 204 });
});
