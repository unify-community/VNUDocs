import { toTimestamp } from "./scoring";
import type { Document, DocumentType } from "./types";
import { buildSearch, type SearchParamsReader } from "./url-filters";

export const documentTypes: readonly DocumentType[] = [
  "exam",
  "slide",
  "lab",
  "note",
];

export type DocumentSort = "upvotes" | "newest";

export interface DocumentListFilters {
  type?: DocumentType;
  studyTerm?: string;
  lecturer?: string;
  sort: DocumentSort;
}

export interface DocumentFilterOptions {
  studyTerms: string[];
  lecturers: string[];
}

export const defaultDocumentFilters: DocumentListFilters = { sort: "upvotes" };

type SortableDocument = Pick<Document, "id" | "approvedAt" | "uploadedAt">;

export function byNewest(a: SortableDocument, b: SortableDocument): number {
  return (
    toTimestamp(b.approvedAt ?? b.uploadedAt) -
      toTimestamp(a.approvedAt ?? a.uploadedAt) || a.id.localeCompare(b.id)
  );
}

/** Cùng số upvote thì tài liệu mới duyệt đứng trước. */
export function sortDocuments<T extends SortableDocument & { upvotes: number }>(
  documents: readonly T[],
  sort: DocumentSort,
): T[] {
  return documents.toSorted(
    sort === "upvotes"
      ? (a, b) => b.upvotes - a.upvotes || byNewest(a, b)
      : byNewest,
  );
}

/** "Kỳ 1, 2025-2026" thành "2025-2026 Kỳ 1", để so theo năm trước. */
const toTermKey = (term: string) => term.split(", ").toReversed().join(" ");

/** Lựa chọn có trong chính danh sách này. Kỳ gần nhất đứng trước. */
export function getDocumentFilterOptions(
  documents: readonly Pick<Document, "studyTerm" | "lecturer">[],
): DocumentFilterOptions {
  return {
    studyTerms: [
      ...new Set(documents.flatMap(({ studyTerm }) => studyTerm ?? [])),
    ].toSorted((a, b) => toTermKey(b).localeCompare(toTermKey(a), "vi")),
    lecturers: [
      ...new Set(documents.flatMap(({ lecturer }) => lecturer ?? [])),
    ].toSorted((a, b) => a.localeCompare(b, "vi")),
  };
}

/** Giá trị không có trong danh sách lựa chọn coi như không lọc. */
export function parseDocumentFilters(
  params: SearchParamsReader,
  { studyTerms, lecturers }: DocumentFilterOptions,
): DocumentListFilters {
  const type = params.get("type");
  const studyTerm = params.get("term");
  const lecturer = params.get("lecturer");
  return {
    type: documentTypes.find((item) => item === type),
    studyTerm: studyTerms.find((item) => item === studyTerm),
    lecturer: lecturers.find((item) => item === lecturer),
    sort: params.get("sort") === "newest" ? "newest" : "upvotes",
  };
}

export function toDocumentSearch({
  type,
  studyTerm,
  lecturer,
  sort,
}: DocumentListFilters): string {
  return buildSearch({
    type,
    term: studyTerm,
    lecturer,
    sort: sort === defaultDocumentFilters.sort ? undefined : sort,
  });
}

export function filterDocuments<
  T extends Pick<Document, "type" | "studyTerm" | "lecturer">,
>(
  documents: readonly T[],
  { type, studyTerm, lecturer }: Partial<DocumentListFilters>,
): T[] {
  return documents.filter(
    (document) =>
      (type === undefined || document.type === type) &&
      (studyTerm === undefined || document.studyTerm === studyTerm) &&
      (lecturer === undefined || document.lecturer === lecturer),
  );
}
