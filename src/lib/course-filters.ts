import { schools } from "./labels";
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

/** Môn chung toàn ĐHQGHN: các trường học cùng một môn, cùng một mã. */
export const isCommonCourse = ({ scope }: Pick<Course, "scope">) =>
  scope === "VNU_COMMON";

/** Trường ghi cạnh tên môn. Môn chung ghi VNU, dù dòng dữ liệu là của trường nào. */
export const getCourseSchool = (
  course: Pick<Course, "school" | "scope">,
): School => (isCommonCourse(course) ? "VNU" : course.school);

/**
 * Môn chung có một dòng dữ liệu cho mỗi trường nhưng chung tài liệu, nên danh
 * sách chỉ giữ một dòng. Ưu tiên dòng của ĐHQGHN.
 */
export function mergeCommonCourses(courses: readonly Course[]): Course[] {
  const kept = new Map<string, Course>();
  for (const course of courses.filter(isCommonCourse)) {
    if (!kept.has(course.code) || course.school === "VNU") {
      kept.set(course.code, course);
    }
  }
  const placed = new Set<string>();
  return courses.flatMap((course) => {
    if (!isCommonCourse(course)) return course;
    if (placed.has(course.code)) return [];
    placed.add(course.code);
    return kept.get(course.code) ?? [];
  });
}

/** VNU là các môn chung; chọn một trường thì gồm cả môn chung trường đó học. */
export const isTaughtAt = (
  course: Pick<Course, "school" | "scope">,
  school: School,
): boolean =>
  course.school === school || (school === "VNU" && isCommonCourse(course));

export interface SchoolShelf {
  school: School;
  courseCount: number;
}

/** Các trường có môn học kèm số môn, môn chung đứng đầu. */
export function getSchoolShelves(courses: readonly Course[]): SchoolShelf[] {
  return ["VNU" as const, ...schools.filter((school) => school !== "VNU")]
    .map((school) => ({
      school,
      courseCount: mergeCommonCourses(
        courses.filter((course) => isTaughtAt(course, school)),
      ).length,
    }))
    .filter(({ courseCount }) => courseCount > 0);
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
      (school === undefined || isTaughtAt(course, school)) &&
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
