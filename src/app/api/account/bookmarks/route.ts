import { api } from "@/lib/server/http";
import { list } from "@/modules/interaction/interaction.service";
export const GET = api(async (req) =>
  Response.json(await list(req, "bookmarks"), {
    headers: { "Cache-Control": "private, no-store" },
  }),
);
