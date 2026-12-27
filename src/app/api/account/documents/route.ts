import { api } from "@/lib/server/http";
import { listMyDocuments } from "@/modules/document/document.service";
export const GET = api(async (req) =>
  Response.json(await listMyDocuments(req), {
    headers: { "Cache-Control": "private, no-store" },
  }),
);
