import { api, docId, type DocContext } from "@/lib/server/http";
import { getMyDispute } from "@/modules/takedown/takedown.service";
export const GET = api(async (req, ctx: DocContext) =>
  Response.json(await getMyDispute(req, await docId(ctx)), {
    headers: { "Cache-Control": "private, no-store" },
  }),
);
