import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { documents as d, reports } from "@/db/schema";

import type { ReportInput } from "./report.types";
export async function insertReport(
  id: string,
  reporterId: string,
  input: ReportInput,
) {
  return db.transaction(async (tx) => {
    const [doc] = await tx
      .select({ id: d.id })
      .from(d)
      .where(and(eq(d.id, id), eq(d.status, "published")))
      .for("share");
    if (!doc) return null;
    const [report] = await tx
      .insert(reports)
      .values({ ...input, documentId: id, reporterId })
      .returning({ id: reports.id, status: reports.status });

    return report;
  });
}
