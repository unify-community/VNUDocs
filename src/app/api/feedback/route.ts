import { api } from "@/lib/server/http";
import { verifyHuman } from "@/lib/server/turnstile";
import { sendFeedback } from "@/modules/feedback/feedback.service";
export const POST = api(async (req) => {
  await verifyHuman(req, "feedback");
  return Response.json(await sendFeedback(req), { status: 201 });
});
