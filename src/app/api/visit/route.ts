import { api } from "@/lib/server/http";
import { recordVisit } from "@/modules/visit/visit.service";
export const POST = api(async (req) => {
  await recordVisit(req);
  return new Response(null, { status: 204 });
});
