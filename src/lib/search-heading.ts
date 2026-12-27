import type { DocumentListFilters } from "./document-filters";
import { documentTypeLabels, schoolLabels } from "./labels";

interface SearchHeadingInput {
  query: string;
  filters: Pick<DocumentListFilters, "type" | "studyTerm" | "school">;
  courseCount: number;
  /** Đã tính bộ lọc, bằng số tài liệu trong danh sách. */
  documentCount: number;
  /** Có tài liệu khớp từ khóa, chưa tính bộ lọc. */
  hasDocuments: boolean;
}

export interface SearchHeading {
  title: string;
  /** Không có khi từ khóa không khớp gì. */
  summary?: string;
}

function getFilterTitle({
  type,
  studyTerm,
  school,
}: SearchHeadingInput["filters"]): string {
  if (!type && !studyTerm && !school) return "Tất cả tài liệu";
  return [
    type ? documentTypeLabels[type] : "Tài liệu",
    studyTerm && studyTerm.charAt(0).toLowerCase() + studyTerm.slice(1),
    school && `của ${schoolLabels[school]}`,
  ]
    .filter(Boolean)
    .join(" ");
}

/** Tiêu đề và số kết quả đầu trang tìm kiếm, luôn khớp với danh sách bên dưới. */
export function getSearchHeading({
  query,
  filters,
  courseCount,
  documentCount,
  hasDocuments,
}: SearchHeadingInput): SearchHeading {
  const counts = [
    courseCount > 0 && `${courseCount} môn học`,
    hasDocuments && `${documentCount} tài liệu`,
  ].filter(Boolean);
  if (query === "") {
    return {
      title: getFilterTitle(filters),
      summary: `${documentCount} tài liệu`,
    };
  }
  return counts.length === 0
    ? { title: `Không tìm thấy gì cho “${query}”` }
    : { title: `Kết quả cho “${query}”`, summary: counts.join(" và ") };
}
