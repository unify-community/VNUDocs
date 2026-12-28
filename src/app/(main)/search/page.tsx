import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingCopy } from "@/components/loading-copy";
import { SearchField } from "@/components/search/search-field";
import {
  CurrentSearchTitle,
  SearchResults,
  SearchResultsFallback,
  SearchTitle,
  type SearchResultsProps,
} from "@/components/search/search-results";
import { SearchBanner } from "@/components/illustrations/search-banner";
import { PageBanner } from "@/components/site/page-banner";
import { SearchForm } from "@/components/site/search-form";
import {
  getDocuments,
  getPublishedDocumentCounts,
  getSchoolsWithCourses,
  isSampleData,
  searchAll,
} from "@/lib/data";
import { parseQuery } from "@/lib/quick-search";
import { createPageMetadata } from "@/lib/site";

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
  const query = parseQuery((await searchParams).q);
  const [{ courses, documents }, documentCounts, schools] = await Promise.all([
    query === ""
      ? getDocuments().then((all) => ({ courses: [], documents: all }))
      : searchAll(query),
    getPublishedDocumentCounts(),
    getSchoolsWithCourses(),
  ]);
  return {
    query,
    courses,
    documents,
    documentCounts,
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
            <SearchResultsFallback
              documents={preview}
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
