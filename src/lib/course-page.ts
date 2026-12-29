import {
  filterCourses,
  groupCourses,
  mergeCommonCourses,
  type CourseFilters,
} from "./course-filters";
import type { Course } from "./types";

export const COURSE_BATCH = 24;
export type Section = "documented" | "pending";
export function coursePage(
  courses: readonly Course[],
  counts: Record<string, number>,
  filters: CourseFilters,
  section?: Section,
  offset = 0,
) {
  const { documented, pending } = groupCourses(
    mergeCommonCourses(filterCourses(courses, filters)),
    counts,
  );
  const limit = section || filters.query ? COURSE_BATCH : 6;
  return {
    totalDocumented: documented.length,
    totalPending: pending.length,
    documented:
      section === "pending" ? [] : documented.slice(offset, offset + limit),
    pending:
      section === "documented" ? [] : pending.slice(offset, offset + limit),
  };
}
export type CoursePage = ReturnType<typeof coursePage>;
