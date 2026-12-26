import { searchCourses } from "./search";
import type { Course, School, Semester } from "./types";
import { buildSearch, type SearchParamsReader } from "./url-filters";

export const semesters: readonly Semester[] = ["HK1", "HK2", "HK3", "HK4"];

export interface CourseFilters {
  school?: School;
  semester?: Semester;
  query?: string;
}

/** Giá trị sai, ví dụ hk=9, coi như không lọc. */
export function parseCourseFilters(
  params: SearchParamsReader,
  schools: readonly School[],
): CourseFilters {
  const semester = params.get("hk")?.toUpperCase();
  const school = params.get("school")?.toUpperCase();
  return {
    query: params.get("q") ?? "",
    semester: semesters.find((item) => item === semester),
    school: schools.find((item) => item === school),
  };
}

export function toCourseSearch({
  query = "",
  semester,
  school,
}: CourseFilters): string {
  return buildSearch({
    q: query.trim() === "" ? undefined : query,
    hk: semester,
    school,
  });
}

export function filterCourses(
  courses: readonly Course[],
  { school, semester, query = "" }: CourseFilters,
): Course[] {
  const matched = query.trim() === "" ? courses : searchCourses(courses, query);
  return matched.filter(
    (course) =>
      (school === undefined || course.school === school) &&
      (semester === undefined || course.semesters.includes(semester)),
  );
}

const byCode = (a: Course, b: Course) => a.code.localeCompare(b.code, "en");

export interface CourseGroups {
  /** Nhiều tài liệu đứng trước, bằng nhau thì theo mã. */
  documented: { course: Course; documentCount: number }[];
  /** Theo mã. */
  pending: Course[];
}

export function groupCourses(
  courses: readonly Course[],
  documentCounts: Readonly<Record<string, number>>,
): CourseGroups {
  const countOf = ({ slug }: Course) => documentCounts[slug] ?? 0;
  return {
    documented: courses
      .filter((course) => countOf(course) > 0)
      .map((course) => ({ course, documentCount: countOf(course) }))
      .toSorted(
        (a, b) =>
          b.documentCount - a.documentCount || byCode(a.course, b.course),
      ),
    pending: courses.filter((course) => countOf(course) === 0).toSorted(byCode),
  };
}
