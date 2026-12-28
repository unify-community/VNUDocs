"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { Glass } from "@/components/glass/glass";
import {
  parseCourseFilters,
  studyYears,
  toCourseSearch,
  type CourseFilters,
  type SchoolShelf,
} from "@/lib/course-filters";
import { studyYearLabels } from "@/lib/labels";
import type { School } from "@/lib/types";
import { writeSearch } from "@/lib/url-filters";
import { COURSE_RESULTS_ID, COURSE_SEARCH_ID } from "./element-ids";
import { SchoolShelfPicker } from "./school-shelf";

const ALL = "all";

/** Đọc thẳng từ thanh địa chỉ, vì useSearchParams cập nhật sau một nhịp. */
const readFilters = (schools: readonly School[]) =>
  parseCourseFilters(new URLSearchParams(window.location.search), schools);

interface CourseSearchFormProps {
  shelves: SchoolShelf[];
  courseCount: number;
  filters: CourseFilters;
}

/** Ô lọc, nhóm nút năm và dãy trường. Danh sách bên dưới đọc cùng bộ lọc từ URL. */
export function CourseSearchForm({
  shelves,
  courseCount,
  filters,
}: CourseSearchFormProps) {
  const schools = shelves.map(({ school }) => school);
  const inputRef = useRef<HTMLInputElement>(null);
  const { query = "", year, school } = filters;

  // Ô nhập không bị điều khiển để bộ gõ tiếng Việt không mất dấu. Chỉ ghi lại
  // khi URL đổi từ nơi khác: nút Back, nút xóa bộ lọc hay liên kết trên navbar.
  useEffect(() => {
    const input = inputRef.current;
    const current = readFilters([]).query ?? "";
    if (input && input.value !== current) input.value = current;
  }, [query]);

  const change = (next: CourseFilters, mode: "push" | "replace") =>
    writeSearch(toCourseSearch({ ...readFilters(schools), ...next }), mode);

  return (
    <div className="course-search">
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          document.getElementById(COURSE_RESULTS_ID)?.focus();
        }}
      >
        <Glass variant="frost" isDense className="search-pill">
          <VisuallyHidden>
            <label htmlFor={COURSE_SEARCH_ID}>
              Tên môn, mã môn hoặc tên tắt
            </label>
          </VisuallyHidden>
          <input
            ref={inputRef}
            id={COURSE_SEARCH_ID}
            type="search"
            name="q"
            enterKeyHint="search"
            autoComplete="off"
            placeholder="Tên môn hoặc mã môn"
            defaultValue={query}
            onChange={(event) =>
              change({ query: event.target.value }, "replace")
            }
          />
          <Button
            type="submit"
            variant="search"
            size="lg"
            label="Tìm"
            className="h-12 shrink-0 px-5"
          />
        </Glass>
      </form>
      <SegmentedControl
        label="Năm học"
        size="lg"
        value={year ?? ALL}
        onChange={(value) =>
          change({ year: studyYears.find((item) => item === value) }, "push")
        }
      >
        <SegmentedControlItem value={ALL} label="Tất cả" />
        {studyYears.map((item) => (
          <SegmentedControlItem
            key={item}
            value={item}
            label={studyYearLabels[item]}
          />
        ))}
      </SegmentedControl>
      {shelves.length > 1 && (
        <SchoolShelfPicker
          shelves={shelves}
          totalCount={courseCount}
          value={school}
          onChange={(value) => change({ school: value }, "push")}
        />
      )}
    </div>
  );
}

export function CourseSearch({
  shelves,
  courseCount,
}: Omit<CourseSearchFormProps, "filters">) {
  const filters = parseCourseFilters(
    useSearchParams(),
    shelves.map(({ school }) => school),
  );
  return (
    <CourseSearchForm
      shelves={shelves}
      courseCount={courseCount}
      filters={filters}
    />
  );
}
