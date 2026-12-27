import { api } from "@/lib/server/http";
import { overview } from "@/modules/admin/admin.service";
export const GET = api(async (req) =>
  Response.json(await overview(req), {
    headers: { "Cache-Control": "private, no-store" },
  }),
);
