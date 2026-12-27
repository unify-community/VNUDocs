import { api, docId, type DocContext } from "@/lib/server/http";
import { state } from "@/modules/interaction/interaction.service";
export const GET = api(async (req, ctx: DocContext) =>
  Response.json(await state(req, await docId(ctx)), {
    headers: { "Cache-Control": "private, no-store" },
  }),
);
