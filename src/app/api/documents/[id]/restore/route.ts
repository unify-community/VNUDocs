import { api, docId, type DocContext } from "@/lib/server/http";
import { restore } from "@/modules/moderation/moderation.service";
export const POST = api(async (req, ctx: DocContext) =>
  Response.json(await restore(req, await docId(ctx))),
);
