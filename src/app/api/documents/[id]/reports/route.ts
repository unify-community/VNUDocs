import { api, docId, type DocContext } from "@/lib/server/http";
import { submitReport } from "@/modules/report/report.service";
export const POST = api(async (req, ctx: DocContext) =>
  Response.json(await submitReport(req, await docId(ctx)), { status: 201 }),
);
