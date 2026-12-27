import { and, eq, desc, sql, or } from "drizzle-orm";
import { db } from "@/db";
import { documents as d, courses, aliases } from "@/db/schema";
import type { SearchQuery } from "./search.types";
export function listCourses() {
  return db
    .select({
      slug: courses.slug,
      code: courses.code,
      name: courses.name,
      school: courses.school,
      credits: courses.credits,
      semesters: courses.semesters,
      aliases: sql`coalesce(array_agg(${aliases.alias}) filter(where ${aliases.alias} is not null),'{}')`,
    })
    .from(courses)
    .leftJoin(aliases, eq(courses.slug, aliases.courseSlug))
    .groupBy(courses.slug)
    .orderBy(courses.code);
}
export function findDocuments({
  q,
  status,
  offset,
  limit,
  courseSlug,
}: SearchQuery) {
  const term = "%" + q.replace(/[\\%_]/g, "\\$&") + "%";

  return db
    .select({
      id: d.id,
      title: d.title,
      type: d.type,
      format: d.format,
      status: d.status,
      courseSlug: d.courseSlug,
      uploaderId: d.uploaderId,
      lecturer: d.lecturer,
      studyTerm: d.studyTerm,
      pageCount: d.pageCount,
      sizeBytes: d.sizeBytes,
      downloadCount: d.downloadCount,
      uploadedAt: d.uploadedAt,
      approvedAt: d.approvedAt,
      rejectedAt: d.rejectedAt,
      rejectionReason: d.rejectionReason,
      tags: sql<
        string[]
      >`array(select tag from document_tags where document_id=${d.id} order by tag)`,
    })
    .from(d)
    .innerJoin(courses, eq(d.courseSlug, courses.slug))
    .where(
      and(
        eq(d.status, status),
        courseSlug ? eq(d.courseSlug, courseSlug) : undefined,
        q
          ? or(
              sql`vnu_fold(${d.title}) like vnu_fold(${term})`,
              sql`vnu_fold(${courses.name}) like vnu_fold(${term})`,
              sql`${courses.code} ilike ${term}`,
              sql`exists(select 1 from course_aliases a where a.course_slug=${d.courseSlug} and vnu_fold(a.alias) like vnu_fold(${term}))`,
              sql`exists(select 1 from document_tags t where t.document_id=${d.id} and vnu_fold(t.tag) like vnu_fold(${term}))`,
            )
          : undefined,
      ),
    )
    .orderBy(desc(d.uploadedAt), d.id)
    .limit(limit)
    .offset(offset);
}
