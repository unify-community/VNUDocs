import { api } from "@/lib/server/http";
import { adminListTakedowns } from "@/modules/takedown/takedown.service";
export const GET = api(async (req) =>
  Response.json(await adminListTakedowns(req), {
    headers: { "Cache-Control": "private, no-store" },
  }),
);
