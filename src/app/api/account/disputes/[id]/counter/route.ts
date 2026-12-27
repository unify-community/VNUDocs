import { api, docId, type DocContext } from "@/lib/server/http";
import { counterDispute } from "@/modules/takedown/takedown.service";
export const POST = api(async (req, ctx: DocContext) =>
  Response.json(await counterDispute(req, await docId(ctx))),
);
