import { reportStatusLabels, schoolLabels } from "@/lib/labels";
import type { Course, Report, ReportStatus } from "@/lib/types";
import { createRecordStore, type StoredRecord } from "./browser-store";

const reportStatusStore = createRecordStore(
  "vnudocs:mock-report-status",
  (value): value is ReportStatus =>
    typeof value === "string" && Object.hasOwn(reportStatusLabels, value),
);

export const setReportStatus = reportStatusStore.setItem;
export const useReportStatuses = reportStatusStore.useValue;

export const applyReportStatus = (
  report: Report,
  statuses: StoredRecord<ReportStatus>,
): Report => ({ ...report, status: statuses[report.id] ?? report.status });

function isCourse(value: unknown): value is Course {
  if (typeof value !== "object" || value === null) return false;
  const course = value as Record<keyof Course, unknown>;
  return (
    typeof course.slug === "string" &&
    typeof course.code === "string" &&
    typeof course.name === "string" &&
    typeof course.credits === "number" &&
    typeof course.school === "string" &&
    Object.hasOwn(schoolLabels, course.school) &&
    Array.isArray(course.semesters) &&
    Array.isArray(course.aliases)
  );
}

/** Môn đã thêm hoặc sửa, theo slug. */
const courseStore = createRecordStore("vnudocs:mock-courses", isCourse);

export const saveCourse = (course: Course) =>
  courseStore.setItem(course.slug, course);
export const useCourseChanges = courseStore.useValue;

/** Môn mới thêm đứng trước. */
export function applyCourseChanges(
  courses: readonly Course[],
  changes: StoredRecord<Course>,
): Course[] {
  const slugs = new Set(courses.map(({ slug }) => slug));
  const added = Object.values(changes).filter(({ slug }) => !slugs.has(slug));
  return [
    ...added.toReversed(),
    ...courses.map((course) => changes[course.slug] ?? course),
  ];
}
