import { api, docId, type DocContext } from "@/lib/server/http";
import { getDownload } from "@/modules/document/document.service";
export const GET = api(async (req, ctx: DocContext) =>
  Response.json(await getDownload(req, await docId(ctx)), {
    headers: { "Cache-Control": "private, no-store" },
  }),
);
