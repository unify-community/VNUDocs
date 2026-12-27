import { api } from "@/lib/server/http";
import { exportAccount } from "@/modules/user/user.service";
export const GET = api(async (req) =>
  Response.json(await exportAccount(req), {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": 'attachment; filename="vnudocs-data-export.json"',
    },
  }),
);
