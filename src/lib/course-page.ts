import {
  filterCourses,
  groupCourses,
  mergeCommonCourses,
  type CourseFilters,
} from "./course-filters";
import type { Course } from "./types";

// The first page and its pagination share the same sorted public list.
// A new catalog snapshot or a change in any document count invalidates it.
const lists = new WeakMap<
  readonly Course[],
  { counts: Record<string, number>; groups: ReturnType<typeof groupCourses> }
>();
function courseGroups(
  courses: readonly Course[],
  counts: Record<string, number>,
  filters: CourseFilters,
) {
  if (filters.school || filters.query?.trim())
    return groupCourses(
      mergeCommonCourses(filterCourses(courses, filters)),
      counts,
    );
  const previous = lists.get(courses);
  if (
    previous &&
    Object.keys(previous.counts).length === Object.keys(counts).length &&
    Object.keys(counts).every((slug) => previous.counts[slug] === counts[slug])
  )
    return previous.groups;
  const groups = groupCourses(mergeCommonCourses(courses), counts);
  lists.set(courses, { counts: { ...counts }, groups });
  return groups;
}
export const COURSE_BATCH = 24;
export type Section = "documented" | "pending";
export function coursePage(
  courses: readonly Course[],
  counts: Record<string, number>,
  filters: CourseFilters,
  section?: Section,
  offset = 0,
) {
  const { documented, pending } = courseGroups(courses, counts, filters);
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
