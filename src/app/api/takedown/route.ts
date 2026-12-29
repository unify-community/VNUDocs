import { verifyHuman } from "@/lib/server/turnstile";
import { api } from "@/lib/server/http";
import { submitTakedown } from "@/modules/takedown/takedown.service";
export const POST = api(async (req) => {
  await verifyHuman(req, "takedown");
  return Response.json(await submitTakedown(req), { status: 201 });
});
