import { Suspense } from "react";
import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { LoadingCopy } from "@/components/loading-copy";
import { SearchField } from "@/components/search/search-field";
import {
  SearchResults,
  SearchResultsFallback,
  type SearchResultsProps,
} from "@/components/search/search-results";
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

type SearchPageProps = PageProps<"/search">;

const ALL_DOCUMENTS = "Tất cả tài liệu";
const FALLBACK_ROWS = 5;

export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const query = parseQuery((await searchParams).q);
  if (query === "") {
    return {
      title: `${ALL_DOCUMENTS} | VNUDocs`,
      description:
        "Đề thi, slide, lab và ghi chú trên VNUDocs, lọc theo loại và kỳ học.",
    };
  }
  return {
    title: `Kết quả cho “${query}” | VNUDocs`,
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

function Title({ title, summary }: { title: string; summary: string }) {
  return (
    <>
      <Heading level={1} type="display-1" className="search-title">
        {title}
      </Heading>
      <Text as="p" display="block" type="large" className="mt-2">
        {summary}
      </Text>
    </>
  );
}

async function ResultsTitle({
  results,
}: {
  results: Promise<SearchResultsProps>;
}) {
  const { query, courses, documents } = await results;
  return query === "" ? (
    <Title title={ALL_DOCUMENTS} summary={`${documents.length} tài liệu.`} />
  ) : (
    <Title
      title={`Kết quả cho “${query}”`}
      summary={`${courses.length} môn học và ${documents.length} tài liệu.`}
    />
  );
}

async function Results({ results }: { results: Promise<SearchResultsProps> }) {
  return <SearchResults {...await results} />;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const results = loadResults(searchParams);
  const preview = await getDocuments({ limit: FALLBACK_ROWS });
  return (
    <>
      <PageBanner>
        <Suspense
          fallback={
            <LoadingCopy>
              <Title title={ALL_DOCUMENTS} summary="0 tài liệu." />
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
