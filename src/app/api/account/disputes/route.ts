import { api } from "@/lib/server/http";
import { myDisputes } from "@/modules/takedown/takedown.service";
export const GET = api(async (req) =>
  Response.json(await myDisputes(req), {
    headers: { "Cache-Control": "private, no-store" },
  }),
);
