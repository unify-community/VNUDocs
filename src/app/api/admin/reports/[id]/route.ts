import { api, docId, type DocContext } from "@/lib/server/http";
import { resolveReport } from "@/modules/report/report.service";
export const PATCH = api(async (req, ctx: DocContext) =>
  Response.json(await resolveReport(req, await docId(ctx))),
);
