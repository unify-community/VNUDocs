import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingCopy } from "@/components/loading-copy";
import { SearchField } from "@/components/search/search-field";
import {
  CurrentSearchTitle,
  SearchResults,
  SearchTitle,
  type SearchResultsProps,
} from "@/components/search/search-results";
import { SearchBanner } from "@/components/illustrations/search-banner";
import { PageBanner } from "@/components/site/page-banner";
import { SearchForm } from "@/components/site/search-form";
import {
  getCourses,
  getDocumentGroups,
  getDocuments,
  getPublishedDocumentCounts,
  getSchoolsWithCourses,
  isSampleData,
} from "@/lib/data";
import {
  DOCUMENTS_PER_PAGE,
  getSearchList,
  getSearchOptions,
  parseDocumentFilters,
  parsePage,
  toDocumentGroups,
} from "@/lib/document-filters";
import { filterCourses, mergeCommonCourses } from "@/lib/course-filters";
import { parseQuery } from "@/lib/quick-search";
import { createPageMetadata } from "@/lib/site";
import { toParamsReader } from "@/lib/url-filters";

// Dữ liệu đọc lúc mở trang, nên không có khung dựng sẵn.
export const instant = false;

type SearchPageProps = PageProps<"/search">;

const ALL_DOCUMENTS = "Tất cả tài liệu";
const FALLBACK_ROWS = 5;

export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const query = parseQuery((await searchParams).q);
  if (query === "") {
    return createPageMetadata({
      title: ALL_DOCUMENTS,
      description:
        "Đề thi, slide, lab và ghi chú trên VNUDocs, lọc theo loại và kỳ học.",
      path: "/search",
    });
  }
  return {
    title: `Kết quả cho “${query}”`,
    description: `Môn học và tài liệu khớp “${query}” trên VNUDocs.`,
    robots: { index: false },
  };
}

async function loadResults(
  searchParams: SearchPageProps["searchParams"],
): Promise<SearchResultsProps> {
  const params = toParamsReader(await searchParams);
  const query = parseQuery(params.get("q"));
  // Không có từ khóa thì xem mọi tài liệu, không kèm môn học.
  const match = query === "" ? {} : { query };
  const [courses, groups, documentCounts, schools] = await Promise.all([
    query === "" ? [] : getCourses(match),
    getDocumentGroups(match),
    query === ""
      ? ({} as Record<string, number>)
      : getPublishedDocumentCounts(),
    getSchoolsWithCourses(),
  ]);
  const page = parsePage(params);
  const filters = parseDocumentFilters(
    params,
    getSearchOptions({ groups, schools }),
    getSearchList(query !== ""),
  );
  const matched = mergeCommonCourses(
    filterCourses(courses, { school: filters.school }),
  );
  const visible = matched.slice(0, 5);
  return {
    query,
    courses: visible,
    courseCount: matched.length,
    documents: await getDocuments({
      ...match,
      ...filters,
      limit: page * DOCUMENTS_PER_PAGE,
    }),
    groups,
    filters,
    page,
    documentCounts: Object.fromEntries(
      visible.map((c) => [c.slug, documentCounts[c.slug] ?? 0]),
    ),
    schools,
    isSample: isSampleData,
  };
}

async function ResultsTitle({
  results,
}: {
  results: Promise<SearchResultsProps>;
}) {
  return <CurrentSearchTitle {...await results} />;
}

async function Results({ results }: { results: Promise<SearchResultsProps> }) {
  return <SearchResults {...await results} />;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const results = loadResults(searchParams);
  const preview = await getDocuments({ limit: FALLBACK_ROWS });
  return (
    <>
      <PageBanner art={<SearchBanner className="banner-search" />}>
        <Suspense
          fallback={
            <LoadingCopy>
              <SearchTitle title={ALL_DOCUMENTS} summary="0 tài liệu" />
            </LoadingCopy>
          }
        >
          <ResultsTitle results={results} />
        </Suspense>
        <div className="course-search">
          <Suspense
            fallback={
              <LoadingCopy>
                <SearchForm query="" />
              </LoadingCopy>
            }
          >
            <SearchField />
          </Suspense>
        </div>
      </PageBanner>
      <Suspense
        fallback={
          <LoadingCopy>
            <SearchResults
              query=""
              courses={[]}
              courseCount={0}
              documents={preview}
              groups={toDocumentGroups(preview)}
              filters={{ sort: getSearchList(false).defaultSort }}
              page={1}
              documentCounts={{}}
              schools={[]}
              isSample={isSampleData}
            />
          </LoadingCopy>
        }
      >
        <Results results={results} />
      </Suspense>
    </>
  );
}
