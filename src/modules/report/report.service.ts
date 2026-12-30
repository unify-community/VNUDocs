import { member } from "@/modules/user/user.service";
import { Failure } from "@/lib/server/http";
import { noteAdmin } from "@/lib/server/security-log";
import { insertReport, reportQueue, closeReport } from "./report.repository";
import { rate } from "@/lib/server/rate-limit";
import { z } from "zod";
import { reportSchema } from "./report.schema";
export async function submitReport(req: Request, id: string) {
  const actor = await member(req);
  const input = reportSchema.parse(await req.json());
  await rate("report", actor.id, 10);
  const report = await insertReport(id, actor.id, input);
  if (!report) throw new Failure(404, "DOCUMENT");
  return report;
}
export async function listReports(req: Request) {
  await member(req, "admin");
  const { id, status, limit, offset } = z
    .object({
      id: z.uuid().optional(),
      status: z.enum(["open", "resolved", "dismissed", "all"]).default("open"),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      offset: z.coerce.number().int().min(0).max(100000).default(0),
    })
    .parse(Object.fromEntries(new URL(req.url).searchParams));
  return reportQueue(
    { id, status: status === "all" ? undefined : status },
    limit,
    offset,
  );
}
export async function resolveReport(req: Request, id: string) {
  const actor = await member(req, "admin");
  const { status, resolutionNote } = z
    .strictObject({
      status: z.enum(["resolved", "dismissed"]),
      resolutionNote: z.string().trim().min(1).max(1000),
    })
    .parse(await req.json());
  const report = await closeReport(id, actor.id, status, resolutionNote);
  if (!report) throw new Failure(409, "REPORT_CONFLICT");
  noteAdmin(req, status);
  return report;
}
