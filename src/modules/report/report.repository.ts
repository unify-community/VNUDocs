import { and, eq, desc } from "drizzle-orm";
import { db } from "@/db";
import { documents as d, reports } from "@/db/schema";

import type { ReportInput } from "./report.types";
export function reportQueue(status: string, limit: number, offset: number) {
  return db
    .select({
      id: reports.id,
      documentId: d.id,
      title: d.title,
      documentStatus: d.status,
      reason: reports.reason,
      details: reports.details,
      status: reports.status,
      createdAt: reports.createdAt,
      resolvedAt: reports.resolvedAt,
      resolutionNote: reports.resolutionNote,
    })
    .from(reports)
    .innerJoin(d, eq(reports.documentId, d.id))
    .where(eq(reports.status, status))
    .orderBy(desc(reports.createdAt), reports.id)
    .limit(limit)
    .offset(offset);
}
export async function closeReport(
  id: string,
  resolvedBy: string,
  status: "resolved" | "dismissed",
  resolutionNote: string,
) {
  const [result] = await db
    .update(reports)
    .set({ resolvedBy, status, resolutionNote, resolvedAt: new Date() })
    .where(and(eq(reports.id, id), eq(reports.status, "open")))
    .returning({
      id: reports.id,
      status: reports.status,
      resolvedAt: reports.resolvedAt,
    });
  return result;
}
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
