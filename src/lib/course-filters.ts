import { searchCourses } from "./search";
import type { Course, School, Semester, StudyYear } from "./types";
import { buildSearch, type SearchParamsReader } from "./url-filters";

export const studyYears: readonly StudyYear[] = ["1", "2"];

/** Mỗi năm có hai học kỳ. */
const yearBySemester: Record<Semester, StudyYear> = {
  HK1: "1",
  HK2: "1",
  HK3: "2",
  HK4: "2",
};

/** Các năm một môn thường được xếp học, không lặp lại. */
export function getStudyYears({
  semesters,
}: Pick<Course, "semesters">): StudyYear[] {
  return [...new Set(semesters.map((semester) => yearBySemester[semester]))];
}

export interface CourseFilters {
  school?: School;
  year?: StudyYear;
  query?: string;
}

/** Giá trị sai, ví dụ nam=9, coi như không lọc. */
export function parseCourseFilters(
  params: SearchParamsReader,
  schools: readonly School[],
): CourseFilters {
  const year = params.get("nam");
  const school = params.get("school")?.toUpperCase();
  return {
    query: params.get("q") ?? "",
    year: studyYears.find((item) => item === year),
    school: schools.find((item) => item === school),
  };
}

export function toCourseSearch({
  query = "",
  year,
  school,
}: CourseFilters): string {
  return buildSearch({
    q: query.trim() === "" ? undefined : query,
    nam: year,
    school,
  });
}

export function filterCourses(
  courses: readonly Course[],
  { school, year, query = "" }: CourseFilters,
): Course[] {
  const matched = query.trim() === "" ? courses : searchCourses(courses, query);
  return matched.filter(
    (course) =>
      (school === undefined || course.school === school) &&
      (year === undefined || getStudyYears(course).includes(year)),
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
