"use client";

import { useRef } from "react";
import { useSearchParams } from "next/navigation";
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
import { useShowMore } from "@/components/show-more";
import { toCourseSearch } from "@/lib/course-filters";
import type { DocumentView } from "@/lib/data";
import {
  filterDocuments,
  getDocumentFilterOptions,
  getSearchList,
  parseDocumentFilters,
  sortDocuments,
  toDocumentSearch,
  type DocumentListFilters,
} from "@/lib/document-filters";
import { parseQuery } from "@/lib/quick-search";
import type { Course, School } from "@/lib/types";
import { writeSearch, type SearchParamsReader } from "@/lib/url-filters";

const MAX_COURSES = 5;
const PAGE_SIZE = 20;
const noChoice = { type: undefined, studyTerm: undefined, school: undefined };

export interface SearchResultsProps {
  query: string;
  courses: Course[];
  /** Có từ khóa thì đã xếp khớp nhất trước. */
  documents: DocumentView[];
  documentCounts: Record<string, number>;
  schools: School[];
  isSample: boolean;
}

interface SearchResultsViewProps extends SearchResultsProps {
  filters: DocumentListFilters;
  onChange: (next: Partial<DocumentListFilters>) => void;
}

const getOptions = ({
  documents,
  schools,
}: Pick<SearchResultsProps, "documents" | "schools">) => ({
  ...getDocumentFilterOptions(documents),
  schools: schools.length > 1 ? schools : [],
});

const filterBySchool = (courses: Course[], school?: School) =>
  courses.filter((course) => school === undefined || course.school === school);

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
function NoDocuments({
  query,
  hasCourses,
}: {
  query: string;
  hasCourses: boolean;
}) {
  return (
    <EmptyState
      headingLevel={2}
      className="wrap-anywhere text-balance"
      title={
        hasCourses
          ? `Chưa có tài liệu nào cho “${query}”`
          : `Không tìm thấy gì cho “${query}”`
      }
      description={
        hasCourses
          ? "Bạn mở trang môn học ở trên để yêu cầu tài liệu, hoặc thử từ khóa khác."
          : "Bạn thử mã môn như CS1058, hoặc tên tắt như CTDL, GT1."
      }
      actions={
        <Button
          size="lg"
          label="Xem danh sách môn học"
          href="/courses"
          className="px-5"
        />
      }
    />
  );
}

export function SearchResultsView({
  query,
  courses,
  documents,
  documentCounts,
  schools,
  isSample,
  filters,
  onChange,
}: SearchResultsViewProps) {
  const resultsRef = useRef<HTMLElement>(null);
  const { type, studyTerm, school, sort } = filters;
  const list = getSearchList(query !== "");
  const options = getOptions({ documents, schools });
  const matched = sortDocuments(filterDocuments(documents, filters), sort);
  const { limit, listRef, showMore } = useShowMore(
    PAGE_SIZE,
    PAGE_SIZE,
    toDocumentSearch(filters, list, query),
  );
  const visibleCourses = filterBySchool(courses, school);
  const groups = { documents, options, list };

  if (documents.length === 0) {
    return (
      <div className="search-body">
        <div className="home-container">
          <MatchedCourses
            query={query}
            courses={visibleCourses}
            documentCounts={documentCounts}
          />
          <NoDocuments query={query} hasCourses={visibleCourses.length > 0} />
        </div>
      </div>
    );
  }

  const clearFilters = () => {
    onChange(noChoice);
    // Nút vừa bấm sẽ biến mất, nên đưa focus về phần tài liệu.
    resultsRef.current?.focus();
  };

  return (
    <div className="search-body">
      <div className="home-container search-columns">
        <aside aria-label="Bộ lọc tài liệu" className="search-side">
          <Heading level={2}>Bộ lọc</Heading>
          <DocumentFilterGroups
            {...groups}
            filters={filters}
            onChange={onChange}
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
                onApply={onChange}
              >
                {(draft, change) => (
                  <DocumentFilterGroups
                    {...groups}
                    filters={draft}
                    onChange={change}
                  />
                )}
              </FilterSheet>
              <DocumentSelectors
                options={{ studyTerms: [] }}
                list={list}
                filters={filters}
                onChange={onChange}
              />
            </div>
            <div className="folder-panel search-panel">
              {matched.length === 0 ? (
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
                  {matched.slice(0, limit).map((document) => (
                    <li key={document.id}>
                      <DocumentRow document={document} hasCourse />
                    </li>
                  ))}
                </ul>
              )}
              {matched.length > limit && (
                <div className="show-more">
                  <Button
                    size="lg"
                    label={`Xem thêm ${Math.min(PAGE_SIZE, matched.length - limit)} tài liệu`}
                    className="px-5"
                    onClick={showMore}
                  />
                </div>
              )}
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

/** Môn học và tài liệu khớp từ khóa. Mọi lựa chọn nằm trên URL. */
export function SearchResults(props: SearchResultsProps) {
  const { query, courses, documents } = props;
  const options = getOptions(props);
  const parse = (params: SearchParamsReader, keyword: string) =>
    parseDocumentFilters(params, options, getSearchList(keyword !== ""));
  const filters = parse(useSearchParams(), query);

  const change = (next: Partial<DocumentListFilters>) => {
    // useSearchParams cập nhật sau một nhịp, nên đọc thẳng thanh địa chỉ.
    const params = new URLSearchParams(window.location.search);
    const keyword = parseQuery(params.get("q"));
    writeSearch(
      toDocumentSearch(
        { ...parse(params, keyword), ...next },
        getSearchList(keyword !== ""),
        keyword,
      ),
      "push",
    );
  };

  const courseCount = filterBySchool(courses, filters.school).length;
  const documentCount = filterDocuments(documents, filters).length;
  return (
    <>
      <VisuallyHidden>
        <span role="status">
          {query === ""
            ? `Có ${documentCount} tài liệu`
            : `Có ${courseCount} môn học và ${documentCount} tài liệu cho “${query}”`}
        </span>
      </VisuallyHidden>
      <SearchResultsView {...props} filters={filters} onChange={change} />
    </>
  );
}

export function SearchResultsFallback(
  props: Pick<SearchResultsProps, "documents" | "isSample">,
) {
  return (
    <SearchResultsView
      {...props}
      query=""
      courses={[]}
      documentCounts={{}}
      schools={[]}
      filters={{ sort: getSearchList(false).defaultSort }}
      onChange={() => undefined}
    />
  );
}
