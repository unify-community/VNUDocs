"use client";

import { useRef } from "react";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { BookPile } from "@/components/courses/book-pile";
import { DocumentFilterGroups } from "@/components/documents/document-filter-groups";
import { DocumentRow } from "@/components/documents/document-row";
import { DocumentSelectors } from "@/components/documents/document-selectors";
import { FilterSheet } from "@/components/documents/filter-sheet";
import { MoreDocuments } from "@/components/documents/more-documents";
import { useDocumentList } from "@/components/documents/use-document-list";
import {
  isTaughtAt,
  mergeCommonCourses,
  toCourseSearch,
} from "@/lib/course-filters";
import type { DocumentView } from "@/lib/data";
import {
  countDocuments,
  getSearchList,
  getSearchOptions,
  type DocumentGroup,
  type DocumentListFilters,
} from "@/lib/document-filters";
import { getSearchHeading, type SearchHeading } from "@/lib/search-heading";
import type { Course, School } from "@/lib/types";

const MAX_COURSES = 5;
const noChoice = { type: undefined, studyTerm: undefined, school: undefined };

export interface SearchResultsProps {
  query: string;
  courses: Course[];
  /** Đã lọc, đã sắp xếp và chỉ gồm những lượt đang xem. */
  documents: DocumentView[];
  /** Mọi tài liệu khớp từ khóa, để đếm số cạnh từng lựa chọn. */
  groups: DocumentGroup[];
  filters: DocumentListFilters;
  page: number;
  documentCounts: Record<string, number>;
  schools: School[];
  isSample: boolean;
}

const filterBySchool = (courses: Course[], school?: School) =>
  mergeCommonCourses(
    courses.filter(
      (course) => school === undefined || isTaughtAt(course, school),
    ),
  );

function MatchedCourses({
  query,
  courses,
  documentCounts,
  school,
}: Pick<SearchResultsProps, "query" | "courses" | "documentCounts"> & {
  school?: School;
}) {
  if (courses.length === 0) return null;
  return (
    <section className="search-courses">
      <Heading level={2} type="display-3">
        Môn học
      </Heading>
      <BookPile
        courses={courses.slice(0, MAX_COURSES)}
        documentCounts={documentCounts}
      />
      {courses.length > MAX_COURSES && (
        <Link
          href={`/courses${toCourseSearch({ query, school })}`}
          type="inherit"
          color="inherit"
          hasUnderline
          className="home-link"
        >
          Xem cả {courses.length} môn
        </Link>
      )}
    </section>
  );
}

/** Từ khóa không khớp tài liệu nào, chưa tính bộ lọc. */
function NoDocuments({ hasCourses }: { hasCourses: boolean }) {
  return (
    <EmptyState
      headingLevel={2}
      className="text-balance"
      title={hasCourses ? "Chưa có tài liệu nào" : "Bạn thử từ khóa khác"}
      description={
        hasCourses
          ? "Bạn mở trang môn học ở trên để yêu cầu tài liệu, hoặc thử từ khóa khác."
          : "Mã môn như CS1058, hoặc tên tắt như CTDL, GT1."
      }
      actions={
        <Button
          size="lg"
          label="Xem các môn học"
          href="/courses"
          className="px-5"
        />
      }
    />
  );
}

/** Môn học và tài liệu khớp từ khóa. Mọi lựa chọn nằm trên URL. */
export function SearchResults({
  query,
  courses,
  documents,
  groups,
  documentCounts,
  schools,
  isSample,
  page,
  filters: current,
}: SearchResultsProps) {
  const resultsRef = useRef<HTMLElement>(null);
  const list = getSearchList(query !== "");
  const { filters, change, showMore, isPending, listRef } = useDocumentList({
    filters: current,
    list,
    query,
    page,
  });
  const { type, studyTerm, school } = filters;
  const total = countDocuments(groups, filters);
  const visibleCourses = filterBySchool(courses, school);
  const choices = {
    groups,
    options: getSearchOptions({ groups, schools }),
    list,
  };

  if (groups.length === 0) {
    return (
      <div className="search-body">
        <div className="home-container">
          <MatchedCourses
            query={query}
            courses={visibleCourses}
            documentCounts={documentCounts}
          />
          <NoDocuments hasCourses={visibleCourses.length > 0} />
        </div>
      </div>
    );
  }

  const clearFilters = () => {
    change(noChoice);
    // Nút vừa bấm sẽ biến mất, nên đưa focus về phần tài liệu.
    resultsRef.current?.focus();
  };

  return (
    <div className="search-body">
      <div className="home-container search-columns">
        <aside aria-label="Bộ lọc tài liệu" className="search-side">
          <Heading level={2}>Bộ lọc</Heading>
          <DocumentFilterGroups
            {...choices}
            filters={filters}
            onChange={change}
          />
        </aside>
        <div className="search-main">
          <MatchedCourses
            query={query}
            courses={visibleCourses}
            documentCounts={documentCounts}
            school={school}
          />
          <section
            ref={resultsRef}
            tabIndex={-1}
            aria-labelledby="tai-lieu-khop"
            className="outline-none"
          >
            <div className="search-tools">
              <Heading level={2} type="display-3" id="tai-lieu-khop">
                Tài liệu
              </Heading>
              <FilterSheet
                filters={{ type, studyTerm, school }}
                cleared={noChoice}
                onApply={change}
              >
                {(draft, changeDraft) => (
                  <DocumentFilterGroups
                    {...choices}
                    filters={draft}
                    onChange={changeDraft}
                  />
                )}
              </FilterSheet>
              <DocumentSelectors
                options={{ studyTerms: [] }}
                list={list}
                filters={filters}
                onChange={change}
              />
            </div>
            <div className="folder-panel search-panel">
              {total === 0 ? (
                <EmptyState
                  headingLevel={3}
                  className="text-balance"
                  title="Không có tài liệu nào khớp bộ lọc"
                  description="Chọn loại hoặc kỳ học khác, hoặc xem lại tất cả."
                  actions={
                    <Button
                      size="lg"
                      label="Xóa bộ lọc"
                      className="px-5"
                      onClick={clearFilters}
                    />
                  }
                />
              ) : (
                <ul ref={listRef}>
                  {documents.map((document) => (
                    <li key={document.id}>
                      <DocumentRow document={document} hasCourse />
                    </li>
                  ))}
                </ul>
              )}
              <MoreDocuments
                remaining={total - documents.length}
                isLoading={isPending}
                onClick={showMore}
              />
              {isSample && (
                <Text as="p" display="block" color="secondary" className="mt-4">
                  Dữ liệu mẫu
                </Text>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export function SearchTitle({ title, summary }: SearchHeading) {
  return (
    <>
      <Heading level={1} type="display-1" maxLines={2} className="search-title">
        {title}
      </Heading>
      {summary && (
        <Text as="p" display="block" type="large" className="mt-2">
          {summary}.
        </Text>
      )}
    </>
  );
}

/** Tiêu đề và số kết quả của đúng danh sách bên dưới. */
export function CurrentSearchTitle(props: SearchResultsProps) {
  const { query, courses, groups, filters } = props;
  const heading = getSearchHeading({
    query,
    filters,
    courseCount: filterBySchool(courses, filters.school).length,
    documentCount: countDocuments(groups, filters),
    hasDocuments: groups.length > 0,
  });
  const { title, summary } = heading;
  return (
    <>
      <SearchTitle {...heading} />
      <VisuallyHidden>
        <span role="status">{summary ? `${title}: ${summary}` : title}</span>
      </VisuallyHidden>
    </>
  );
}
