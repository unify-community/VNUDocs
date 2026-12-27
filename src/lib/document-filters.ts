import { toTimestamp } from "./scoring";
import type { Document, DocumentType } from "./types";
import { buildSearch, type SearchParamsReader } from "./url-filters";

/** Loại có thẻ lọc riêng. Ghi chú không có thẻ, chỉ nằm trong "Tất cả". */
export const filterableTypes: readonly DocumentType[] = [
  "exam",
  "slide",
  "lab",
];

export type DocumentSort = "upvotes" | "newest";

export interface DocumentListFilters {
  type?: DocumentType;
  studyTerm?: string;
  sort: DocumentSort;
}

export interface DocumentFilterOptions {
  studyTerms: string[];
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
  documents: readonly Pick<Document, "studyTerm">[],
): DocumentFilterOptions {
  return {
    studyTerms: [
      ...new Set(documents.flatMap(({ studyTerm }) => studyTerm ?? [])),
    ].toSorted((a, b) => toTermKey(b).localeCompare(toTermKey(a), "vi")),
  };
}

/** Giá trị không có trong danh sách lựa chọn coi như không lọc. */
export function parseDocumentFilters(
  params: SearchParamsReader,
  { studyTerms }: DocumentFilterOptions,
): DocumentListFilters {
  const type = params.get("type");
  const studyTerm = params.get("term");
  return {
    type: filterableTypes.find((item) => item === type),
    studyTerm: studyTerms.find((item) => item === studyTerm),
    sort: params.get("sort") === "newest" ? "newest" : "upvotes",
  };
}

export function toDocumentSearch({
  type,
  studyTerm,
  sort,
}: DocumentListFilters): string {
  return buildSearch({
    type,
    term: studyTerm,
    sort: sort === defaultDocumentFilters.sort ? undefined : sort,
  });
}

export function filterDocuments<T extends Pick<Document, "type" | "studyTerm">>(
  documents: readonly T[],
  { type, studyTerm }: Partial<DocumentListFilters>,
): T[] {
  return documents.filter(
    (document) =>
      (type === undefined || document.type === type) &&
      (studyTerm === undefined || document.studyTerm === studyTerm),
  );
}
