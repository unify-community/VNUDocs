import { and, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { courses, documents as d, reports, user } from "@/db/schema";
import { uploader } from "@/modules/document/document.view";

import type { ReportInput } from "./report.types";
const reporter = alias(user, "reporter");
/** Báo cáo đang mở đứng trước, gửi trước đứng đầu. Đã đóng thì mới nhất trước. */
export function reportQueue(
  { id, status }: { id?: string; status?: string },
  limit: number,
  offset: number,
) {
  const isOpen = sql`${reports.status} = 'open'`;
  return db
    .select({
      id: reports.id,
      documentId: d.id,
      title: d.title,
      documentStatus: d.status,
      courseCode: courses.code,
      courseName: courses.name,
      uploaderNickname: uploader.nickname,
      reporterNickname: reporter.nickname,
      reason: reports.reason,
      details: reports.details,
      status: reports.status,
      createdAt: reports.createdAt,
      resolvedAt: reports.resolvedAt,
      resolutionNote: reports.resolutionNote,
    })
    .from(reports)
    .innerJoin(d, eq(reports.documentId, d.id))
    .innerJoin(courses, eq(courses.slug, d.courseSlug))
    .leftJoin(uploader, eq(uploader.id, d.uploaderId))
    .leftJoin(reporter, eq(reporter.id, reports.reporterId))
    .where(
      and(
        id === undefined ? undefined : eq(reports.id, id),
        status === undefined ? undefined : eq(reports.status, status),
      ),
    )
    .orderBy(
      sql`${isOpen} desc`,
      sql`case when ${isOpen} then ${reports.createdAt} end asc`,
      sql`${reports.createdAt} desc`,
      reports.id,
    )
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
