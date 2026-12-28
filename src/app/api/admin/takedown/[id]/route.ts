import { api, docId, type DocContext } from "@/lib/server/http";
import { adminActTakedown } from "@/modules/takedown/takedown.service";
export const PATCH = api(async (req, ctx: DocContext) =>
  Response.json(await adminActTakedown(req, await docId(ctx))),
);
