import { api } from "@/lib/server/http";
import { stats } from "@/modules/admin/admin.service";
export const GET = api(async (req) =>
  Response.json(await stats(req), {
    headers: { "Cache-Control": "private, no-store" },
  }),
);
