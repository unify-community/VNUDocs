import { api, docId, type DocContext } from "@/lib/server/http";
import { confirm } from "@/modules/document/document.service";
export const POST = api(async (req, ctx: DocContext) =>
  Response.json(await confirm(req, await docId(ctx))),
);
