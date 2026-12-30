import { api } from "@/lib/server/http";
import { adminFeedback } from "@/modules/feedback/feedback.service";
export const GET = api(async (req) => Response.json(await adminFeedback(req)));
