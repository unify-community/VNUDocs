import type { DocumentView } from "./data";
export type Candidate = Pick<
  DocumentView,
  | "id"
  | "courseSlug"
  | "title"
  | "studyTerm"
  | "type"
  | "status"
  | "format"
  | "uploadedAt"
>;

export function matchingDocuments(
  source: Candidate,
  rows: Candidate[],
  sameTerm: boolean,
) {
  return rows.filter(
    (row) =>
      row.id !== source.id &&
      row.courseSlug === source.courseSlug &&
      row.type === source.type &&
      (row.status === "published" || row.status === "pending") &&
      (!sameTerm || !source.studyTerm || row.studyTerm === source.studyTerm),
  );
}
