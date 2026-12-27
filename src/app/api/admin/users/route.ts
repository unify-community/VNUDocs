import { api } from "@/lib/server/http";
import { usersQueue } from "@/modules/admin/admin.service";
export const GET = api(async (req) =>
  Response.json(await usersQueue(req), {
    headers: { "Cache-Control": "private, no-store" },
  }),
);
