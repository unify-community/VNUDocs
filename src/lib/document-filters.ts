import { toTimestamp } from "./scoring";
import { matchesText } from "./search";
import type { Document, DocumentType, School } from "./types";
import { buildSearch, type SearchParamsReader } from "./url-filters";

/** Loại có thẻ lọc ở trang môn học. Ghi chú không có thẻ, chỉ nằm trong "Tất cả". */
export const filterableTypes: readonly DocumentType[] = [
  "exam",
  "slide",
  "lab",
];

/** "relevance" chỉ có khi tìm theo từ khóa. */
export type DocumentSort = "relevance" | "upvotes" | "newest";

/** Danh sách nào lọc được theo loại nào và sắp xếp được theo cách nào. */
export interface DocumentListKind {
  types: readonly DocumentType[];
  sorts: readonly DocumentSort[];
  defaultSort: DocumentSort;
}

export const courseList: DocumentListKind = {
  types: filterableTypes,
  sorts: ["upvotes", "newest"],
  defaultSort: "upvotes",
};

const searchTypes: readonly DocumentType[] = ["exam", "slide", "lab", "note"];

/** Trang tìm kiếm lọc được cả Ghi chú, vì trang chủ có thẻ dẫn tới đó. */
export function getSearchList(hasQuery: boolean): DocumentListKind {
  return hasQuery
    ? {
        types: searchTypes,
        sorts: ["relevance", "upvotes", "newest"],
        defaultSort: "relevance",
      }
    : {
        types: searchTypes,
        sorts: ["upvotes", "newest"],
        defaultSort: "newest",
      };
}

export interface DocumentListFilters {
  type?: DocumentType;
  studyTerm?: string;
  school?: School;
  sort: DocumentSort;
}

export interface DocumentFilterOptions {
  studyTerms: string[];
  /** Trống khi danh sách không lọc theo trường. */
  schools?: readonly School[];
}

/** Các tài liệu giống nhau ở mọi thứ lọc được, gộp thành một dòng có số đếm. */
export interface DocumentGroup {
  type: DocumentType;
  studyTerm: string | null;
  course: { school: School };
  count: number;
}

export function toDocumentGroups(
  documents: readonly Omit<DocumentGroup, "count">[],
): DocumentGroup[] {
  const groups = new Map<string, DocumentGroup>();
  for (const { type, studyTerm, course } of documents) {
    const key = JSON.stringify([type, studyTerm, course.school]);
    const { school } = course;
    const count = (groups.get(key)?.count ?? 0) + 1;
    groups.set(key, { type, studyTerm, course: { school }, count });
  }
  return [...groups.values()];
}

/** Số tài liệu còn lại sau khi lọc. */
export const countDocuments = (
  groups: readonly DocumentGroup[],
  filters: Partial<DocumentListFilters> = {},
): number =>
  filterDocuments(groups, filters).reduce((sum, { count }) => sum + count, 0);

/** Số tài liệu mỗi lần bấm "Xem thêm". */
export const DOCUMENTS_PER_PAGE = 20;
export const MAX_PAGE = 50;

/** Trang 3 nghĩa là đang hiện ba lượt đầu. Giá trị lạ thì về lượt đầu tiên. */
export function parsePage(params: SearchParamsReader): number {
  const page = params.get("page") ?? "";
  return /^[1-9]\d?$/.test(page) ? Math.min(Number(page), MAX_PAGE) : 1;
}

type SortableDocument = Pick<Document, "id" | "approvedAt" | "uploadedAt">;

export function byNewest(a: SortableDocument, b: SortableDocument): number {
  return (
    toTimestamp(b.approvedAt ?? b.uploadedAt) -
      toTimestamp(a.approvedAt ?? a.uploadedAt) || a.id.localeCompare(b.id)
  );
}

/**
 * Cùng số upvote thì tài liệu mới duyệt đứng trước. "relevance" giữ nguyên thứ
 * tự, vì danh sách đã được rankByRelevance xếp sẵn.
 */
export function sortDocuments<T extends SortableDocument & { upvotes: number }>(
  documents: readonly T[],
  sort: DocumentSort,
): T[] {
  if (sort === "relevance") return [...documents];
  return documents.toSorted(
    sort === "upvotes"
      ? (a, b) => b.upvotes - a.upvotes || byNewest(a, b)
      : byNewest,
  );
}

type RankableDocument = SortableDocument &
  Pick<Document, "title" | "courseSlug"> & { upvotes: number };

/**
 * Chỉ giữ tài liệu khớp từ khóa: khớp ở tên đứng trước, rồi tới môn học. Bằng
 * nhau thì xét upvote, rồi ngày duyệt.
 */
export function rankByRelevance<T extends RankableDocument>(
  documents: readonly T[],
  query: string,
  matchedCourseSlugs: ReadonlySet<string>,
): T[] {
  const getScore = ({ title, courseSlug }: T) => {
    if (matchesText(title, query)) return 2;
    return matchedCourseSlugs.has(courseSlug) ? 1 : 0;
  };
  return sortDocuments(documents, "upvotes")
    .map((document) => ({ document, score: getScore(document) }))
    .filter(({ score }) => score > 0)
    .toSorted((a, b) => b.score - a.score)
    .map(({ document }) => document);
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
  { studyTerms, schools = [] }: DocumentFilterOptions,
  { types, sorts, defaultSort }: DocumentListKind = courseList,
): DocumentListFilters {
  const type = params.get("type");
  const studyTerm = params.get("term");
  const school = params.get("school")?.toUpperCase();
  const sort = params.get("sort");
  return {
    type: types.find((item) => item === type),
    studyTerm: studyTerms.find((item) => item === studyTerm),
    school: schools.find((item) => item === school),
    sort: sorts.find((item) => item === sort) ?? defaultSort,
  };
}

export function toDocumentSearch(
  { type, studyTerm, school, sort }: DocumentListFilters,
  { defaultSort }: DocumentListKind = courseList,
  query = "",
  page = 1,
): string {
  return buildSearch({
    q: query,
    type,
    term: studyTerm,
    school,
    sort: sort === defaultSort ? undefined : sort,
    page: page > 1 ? String(page) : undefined,
  });
}

type FilterableDocument = Pick<Document, "type" | "studyTerm"> & {
  course?: { school: School };
};

export function filterDocuments<T extends FilterableDocument>(
  documents: readonly T[],
  { type, studyTerm, school }: Partial<DocumentListFilters>,
): T[] {
  return documents.filter(
    (document) =>
      (type === undefined || document.type === type) &&
      (studyTerm === undefined || document.studyTerm === studyTerm) &&
      (school === undefined || document.course?.school === school),
  );
}

/** Lựa chọn của trang tìm kiếm. Chỉ có một trường thì không có gì để lọc. */
export const getSearchOptions = ({
  groups,
  schools,
}: {
  groups: DocumentGroup[];
  schools: School[];
}) => ({
  ...getDocumentFilterOptions(groups),
  schools: schools.length > 1 ? schools : [],
});
