import { sql } from "drizzle-orm";

// Qualify outer columns explicitly even when Drizzle selects a single table.
// Ordered arrays keep the API stable without joining multiple one-to-many sets.
export const storedFormat = sql<string>`(select f.format from file_extensions f where f.extension=documents.extension)`;
export const storedMime = sql<string>`(select m.mime from file_extensions f join document_formats m using(format) where f.extension=documents.extension)`;
export const consentPurpose = sql<string>`(select v.purpose from consent_versions v where v.doc_type=consent_logs.doc_type and v.version=consent_logs.version)`;
export const semestersOfCourse = sql<
  string[]
>`array(select cs.semester from course_semesters cs where cs.course_slug=course_listing.slug order by cs.position)`;
export const evidenceOfCase = sql<
  string[]
>`array(select te.evidence from takedown_evidence te where te.takedown_id=takedown_requests.id order by te.position)`;

export function semesterRows(courseSlug: string, semesters: readonly string[]) {
  return [...new Set(semesters)].map((semester, index) => ({
    courseSlug,
    semester,
    position: index + 1,
  }));
}

// Match the composite definition, never the title or code alone.
export function courseFamily(slug: string) {
  return sql`documents.course_slug IN (
   SELECT member.slug FROM courses origin JOIN courses member USING(code,namespace)
   WHERE origin.slug=${slug}
 )`;
}
