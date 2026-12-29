import { publicUploaderId, uploader } from "@/modules/document/document.view";
import {
  courseFamily,
  storedFormat,
  semestersOfCourse,
} from "@/db/projections";
import { and, eq, desc, sql, or } from "drizzle-orm";
import { db } from "@/db";
import {
  documents as d,
  courses,
  aliases,
  requests,
  votes,
  user,
  documentTags,
} from "@/db/schema";
import type { SearchQuery } from "./search.types";
import { voteCount, effectiveVote } from "@/modules/interaction/vote-count";

export async function publishedDetail(id: string) {
  const [item] = await db
    .select({
      id: d.id,
      title: d.title,
      type: d.type,
      format: storedFormat,
      courseSlug: d.courseSlug,
      uploaderId: publicUploaderId,
      lecturer: d.lecturer,
      studyTerm: d.studyTerm,
      pageCount: d.pageCount,
      sizeBytes: d.sizeBytes,
      downloadCount: d.downloadCount,
      approvedAt: d.approvedAt,
      uploadedAt: d.uploadedAt,
      upvotes: voteCount(1),
      downvotes: voteCount(-1),
      tags: sql<
        string[]
      >`array(select tag from document_tags where document_id=${d.id} order by tag)`,
      related: sql`array_to_json(array(
      select json_build_object('id',other.id,'title',other.title,'type',other.type,
        'format',(select f.format from file_extensions f where f.extension=other.extension),'courseSlug',other.course_slug,'school',c.school)
      from documents other join course_listing c on c.slug=other.course_slug
      where other.status='published' and other.id<>${d.id}
      and (c.slug=${courses.slug} or (c.code=${courses.code} and c.scope=${courses.scope} and c.scope<>'SCHOOL_SPECIFIC') or (c.school<>${courses.school} and vnu_fold(c.name)=vnu_fold(${courses.name})))
      order by (c.slug=${courses.slug}) desc,other.approved_at desc,other.id limit 6
    ))`,
    })
    .from(d)
    .innerJoin(courses, eq(d.courseSlug, courses.slug))
    .leftJoin(uploader, eq(uploader.id, d.uploaderId))
    .where(and(eq(d.id, id), eq(d.status, "published")));
  return item;
}
export function listRequestCounts() {
  return db
    .select({ slug: requests.courseSlug, count: sql<number>`count(*)::int` })
    .from(requests)
    .groupBy(requests.courseSlug);
}
export function listCourses() {
  return db
    .select({
      scope: courses.scope,
      slug: courses.slug,
      code: courses.code,
      name: courses.name,
      school: courses.school,
      credits: courses.credits,
      semesters: semestersOfCourse,
      aliases: sql`coalesce(array_agg(${aliases.alias}) filter(where ${aliases.alias} is not null),'{}')`,
    })
    .from(courses)
    .leftJoin(aliases, eq(courses.slug, aliases.courseSlug))
    .groupBy(
      courses.slug,
      courses.code,
      courses.school,
      courses.name,
      courses.credits,
      courses.scope,
    )
    .orderBy(courses.code, courses.slug);
}
export function findDocuments({
  q,
  status,
  offset,
  limit,
  courseSlug,
}: SearchQuery) {
  const term = "%" + q.replace(/[\\%_]/g, "\\$&") + "%";
  const voteTotals = db
    .select({
      documentId: votes.documentId,
      upvotes: sql<number>`count(*) filter (where ${votes.value} = 1)::int`.as(
        "upvotes",
      ),
      downvotes:
        sql<number>`count(*) filter (where ${votes.value} = -1)::int`.as(
          "downvotes",
        ),
    })
    .from(votes)
    .innerJoin(d, eq(votes.documentId, d.id))
    .innerJoin(user, eq(votes.userId, user.id))
    .where(effectiveVote)
    .groupBy(votes.documentId)
    .as("vote_totals");
  const tagTotals = db
    .select({
      documentId: documentTags.documentId,
      tags: sql<
        string[]
      >`array_agg(${documentTags.tag} order by ${documentTags.tag})`.as("tags"),
    })
    .from(documentTags)
    .groupBy(documentTags.documentId)
    .as("tag_totals");

  return db
    .select({
      id: d.id,
      title: d.title,
      type: d.type,
      format: storedFormat,
      status: d.status,
      courseSlug: d.courseSlug,
      uploaderId: status === "pending" ? d.uploaderId : publicUploaderId,
      lecturer: d.lecturer,
      studyTerm: d.studyTerm,
      pageCount: d.pageCount,
      sizeBytes: d.sizeBytes,
      downloadCount: d.downloadCount,
      upvotes: sql<number>`coalesce(${voteTotals.upvotes}, 0)::int`,
      downvotes: sql<number>`coalesce(${voteTotals.downvotes}, 0)::int`,
      uploadedAt: d.uploadedAt,
      approvedAt: d.approvedAt,
      rejectedAt: d.rejectedAt,
      rejectionReason: d.rejectionReason,
      tags: sql<string[]>`coalesce(${tagTotals.tags}, '{}')`,
    })
    .from(d)
    .innerJoin(courses, eq(d.courseSlug, courses.slug))
    .leftJoin(uploader, eq(uploader.id, d.uploaderId))
    .leftJoin(voteTotals, eq(voteTotals.documentId, d.id))
    .leftJoin(tagTotals, eq(tagTotals.documentId, d.id))
    .where(
      and(
        eq(d.status, status),
        courseSlug ? courseFamily(courseSlug) : undefined,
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
