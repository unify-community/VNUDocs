import { api } from "@/lib/server/http";
import { requestsQueue } from "@/modules/admin/admin.service";
export const GET = api(async (req) =>
  Response.json(await requestsQueue(req), {
    headers: { "Cache-Control": "private, no-store" },
  }),
);
