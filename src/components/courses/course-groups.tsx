"use client";

import { useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import {
  filterCourses,
  groupCourses,
  parseCourseFilters,
  type CourseFilters,
} from "@/lib/course-filters";
import { schoolLabels, semesterLabels } from "@/lib/labels";
import type { Course, School } from "@/lib/types";
import { writeSearch } from "@/lib/url-filters";
import { BookCover } from "./book-cover";
import { BookPile } from "./book-pile";
import { COURSE_RESULTS_ID, COURSE_SEARCH_ID } from "./element-ids";

interface CourseGroupsProps {
  courses: Course[];
  documentCounts: Record<string, number>;
  schools: School[];
  isSample: boolean;
}

/** Nói lại đúng những gì đang lọc, ví dụ: khớp "abc" ở học kỳ 2. */
function describeFilters({ query = "", semester, school }: CourseFilters) {
  return [
    query.trim() !== "" && `khớp "${query.trim()}"`,
    semester && `ở ${semesterLabels[semester].toLowerCase()}`,
    school && `của ${schoolLabels[school]}`,
  ]
    .filter(Boolean)
    .join(" ");
}

function clearFilters() {
  writeSearch("", "push");
  // Nút vừa bấm sẽ biến mất, nên đưa focus về ô lọc.
  document.getElementById(COURSE_SEARCH_ID)?.focus();
}

export function CourseGroupList({
  courses,
  documentCounts,
  isSample,
  filters,
}: Omit<CourseGroupsProps, "schools"> & { filters: CourseFilters }) {
  const { documented, pending } = groupCourses(
    filterCourses(courses, filters),
    documentCounts,
  );
  if (documented.length + pending.length === 0) {
    return (
      <div className="course-group home-container">
        <EmptyState
          headingLevel={2}
          title={`Không có môn nào ${describeFilters(filters)}`}
          description="Thử tên ngắn hơn, mã môn, hoặc bỏ bớt điều kiện lọc."
          actions={
            <Button
              size="lg"
              label="Xóa bộ lọc"
              className="px-5"
              onClick={clearFilters}
            />
          }
          className="wrap-anywhere text-balance"
        />
      </div>
    );
  }
  return (
    <>
      {documented.length > 0 && (
        <section className="course-group">
          <div className="home-container">
            <Heading level={2} type="display-3">
              Đã có tài liệu
            </Heading>
            <Text as="p" display="block" className="mt-1">
              {documented.length} môn, xếp theo số tài liệu.
              {isSample && " Dữ liệu mẫu."}
            </Text>
            <ul className="book-covers">
              {documented.map(({ course, documentCount }) => (
                <li key={course.slug}>
                  <BookCover course={course} documentCount={documentCount} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      {pending.length > 0 && (
        <section className="course-group">
          <div className="home-container">
            <Heading level={2} type="display-3">
              Chưa có tài liệu
            </Heading>
            <Text as="p" display="block" className="mt-1">
              {pending.length} môn đang chờ người góp đầu tiên.
            </Text>
            <BookPile courses={pending} />
          </div>
        </section>
      )}
    </>
  );
}

export function CourseGroups({ schools, ...props }: CourseGroupsProps) {
  const filters = parseCourseFilters(useSearchParams(), schools);
  const count = filterCourses(props.courses, filters).length;
  return (
    <div
      id={COURSE_RESULTS_ID}
      tabIndex={-1}
      role="group"
      aria-label="Danh sách môn học"
      className="outline-none"
    >
      <VisuallyHidden>
        <span role="status">Đang hiện {count} môn học</span>
      </VisuallyHidden>
      <CourseGroupList {...props} filters={filters} />
    </div>
  );
}
