import { api, docId, type DocContext } from "@/lib/server/http";
import {
  changeFeedback,
  removeFeedback,
} from "@/modules/feedback/feedback.service";
export const PATCH = api(async (req, ctx: DocContext) =>
  Response.json(await changeFeedback(req, await docId(ctx))),
);
export const DELETE = api(async (req, ctx: DocContext) => {
  await removeFeedback(req, await docId(ctx));
  return new Response(null, { status: 204 });
});
