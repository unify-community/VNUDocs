import { api } from "@/lib/server/http";
import { listPending } from "@/modules/moderation/moderation.service";
export const GET = api(async (req) =>
  Response.json(await listPending(req), {
    headers: { "Cache-Control": "private, no-store" },
  }),
);
