import { api } from "@/lib/server/http";
import { beginFeedbackImage } from "@/modules/feedback/feedback.service";
export const POST = api(async (req) =>
  Response.json(await beginFeedbackImage(req), { status: 201 }),
);
