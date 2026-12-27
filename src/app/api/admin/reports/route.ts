import { api } from "@/lib/server/http";
import { listReports } from "@/modules/report/report.service";
export const GET = api(async (req) =>
  Response.json(await listReports(req), {
    headers: { "Cache-Control": "private, no-store" },
  }),
);
