import { api, docId, type DocContext } from "@/lib/server/http";
import { resubmit } from "@/modules/document/document.service";
export const POST = api(async (req, ctx: DocContext) =>
  Response.json(await resubmit(req, await docId(ctx))),
);
