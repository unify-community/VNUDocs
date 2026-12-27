import { member } from "@/modules/user/user.service";
import { Failure } from "@/lib/server/http";
import { insertReport } from "./report.repository";
import { reportSchema } from "./report.schema";
export async function submitReport(req: Request, id: string) {
  const actor = await member(req);
  const input = reportSchema.parse(await req.json());
  const report = await insertReport(id, actor.id, input);
  if (!report) throw new Failure(404, "DOCUMENT");
  return report;
}
