import type { SearchResults } from "./data";
import { getCourseSchool, mergeCommonCourses } from "./course-filters";
import type { DocumentType, School } from "./types";

export const MAX_QUERY_LENGTH = 100;

/** Từ khóa trên URL có thể thiếu, lặp lại hoặc quá dài. */
export function parseQuery(
  value: string | string[] | null | undefined,
): string {
  const query = (Array.isArray(value) ? value[0] : value) ?? "";
  return [...query.trim()].slice(0, MAX_QUERY_LENGTH).join("").trim();
}

export const MAX_RESULTS_PER_GROUP = 5;

/** Phần dữ liệu GET /api/search trả về cho hộp tìm nhanh. */
export interface QuickSearchResponse {
  courses: { slug: string; code: string; name: string; school: School }[];
  documents: {
    id: string;
    title: string;
    type: DocumentType;
    courseCode: string;
    school: School;
  }[];
}

export function toQuickSearchResponse({
  courses,
  documents,
}: SearchResults): QuickSearchResponse {
  return {
    courses: mergeCommonCourses(courses)
      .slice(0, MAX_RESULTS_PER_GROUP)
      .map((course) => ({
        slug: course.slug,
        code: course.code,
        name: course.name,
        school: getCourseSchool(course),
      })),
    documents: documents
      .slice(0, MAX_RESULTS_PER_GROUP)
      .map(({ id, title, type, course }) => ({
        id,
        title,
        type,
        courseCode: course.code,
        school: course.school,
      })),
  };
}

export function getSearchHref(query: string): string {
  return `/search?${new URLSearchParams({ q: query.trim() })}`;
}
