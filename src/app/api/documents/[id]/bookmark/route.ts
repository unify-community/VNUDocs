import { api, docId, type DocContext } from "@/lib/server/http";
import { change } from "@/modules/interaction/interaction.service";
export const PUT = api(async (req, ctx: DocContext) => {
  await change(req, await docId(ctx), "bookmark");
  return new Response(null, { status: 204 });
});
export const DELETE = PUT;
