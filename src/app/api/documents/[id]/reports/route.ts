import { verifyHuman } from "@/lib/server/turnstile";
import { api, docId, type DocContext } from "@/lib/server/http";
import { submitReport } from "@/modules/report/report.service";
export const POST = api(async (req, ctx: DocContext) => {
  await verifyHuman(req, "report");
  return Response.json(await submitReport(req, await docId(ctx)), {
    status: 201,
  });
});
