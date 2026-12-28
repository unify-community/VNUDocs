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
  mergeCommonCourses,
  parseCourseFilters,
  type CourseFilters,
} from "@/lib/course-filters";
import { useShowMore } from "@/components/show-more";
import { schoolLabels, studyYearLabels } from "@/lib/labels";
import type { Course, School } from "@/lib/types";
import { writeSearch } from "@/lib/url-filters";
import { BookCover } from "./book-cover";
import { BookPile } from "./book-pile";
import { COURSE_RESULTS_ID, COURSE_SEARCH_ID } from "./element-ids";

/** Số môn thấy ngay ở mỗi nhóm, vừa một hàng bìa sách trên màn hình rộng. */
const FIRST_COUNT = 6;

interface CourseGroupsProps {
  courses: Course[];
  documentCounts: Record<string, number>;
  schools: School[];
  isSample: boolean;
}

/** Nói lại đúng những gì đang lọc, ví dụ: khớp "abc" ở năm 2. */
function describeFilters({ query = "", year, school }: CourseFilters) {
  return [
    query.trim() !== "" && `khớp "${query.trim()}"`,
    year && `ở ${studyYearLabels[year].toLowerCase()}`,
    school &&
      (school === "VNU"
        ? "trong nhóm môn chung"
        : `của ${schoolLabels[school]}`),
  ]
    .filter(Boolean)
    .join(" ");
}

function ShowAllButton({
  count,
  onClick,
}: {
  count: number;
  onClick: () => void;
}) {
  return (
    <div className="show-more">
      <Button
        size="lg"
        label={`Xem tất cả ${count} môn`}
        className="px-6"
        onClick={onClick}
      />
    </div>
  );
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
    mergeCommonCourses(filterCourses(courses, filters)),
    documentCounts,
  );
  // Đang gõ tìm thì hiện đủ, vì môn cần tìm có thể nằm ở phần bị rút gọn.
  const firstCount = filters.query ? Infinity : FIRST_COUNT;
  const resetKey = JSON.stringify(filters);
  const { listRef: coversRef, ...covers } = useShowMore(
    firstCount,
    Infinity,
    resetKey,
  );
  const { listRef: pileRef, ...pile } = useShowMore(
    firstCount,
    Infinity,
    resetKey,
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
            <ul ref={coversRef} className="book-covers">
              {documented
                .slice(0, covers.limit)
                .map(({ course, documentCount }) => (
                  <li key={course.slug}>
                    <BookCover course={course} documentCount={documentCount} />
                  </li>
                ))}
            </ul>
            {documented.length > covers.limit && (
              <ShowAllButton
                count={documented.length}
                onClick={covers.showMore}
              />
            )}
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
            <BookPile
              courses={pending.slice(0, pile.limit)}
              listRef={pileRef}
            />
            {pending.length > pile.limit && (
              <ShowAllButton count={pending.length} onClick={pile.showMore} />
            )}
          </div>
        </section>
      )}
    </>
  );
}

export function CourseGroups({ schools, ...props }: CourseGroupsProps) {
  const filters = parseCourseFilters(useSearchParams(), schools);
  const count = mergeCommonCourses(
    filterCourses(props.courses, filters),
  ).length;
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
