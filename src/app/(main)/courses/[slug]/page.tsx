import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { BookCover } from "@/components/courses/book-cover";
import { RequestButton } from "@/components/courses/request-button";
import { DocumentsFolder } from "@/components/documents/documents-folder";
import { CatPeek } from "@/components/illustrations/cats";
import { PageBanner } from "@/components/site/page-banner";
import { UploadButton } from "@/components/site/upload-button";
import { getStudyYears } from "@/lib/course-filters";
import {
  getCourseBySlug,
  getDocumentGroups,
  getDocuments,
  isSampleData,
} from "@/lib/data";
import {
  countDocuments,
  DOCUMENTS_PER_PAGE,
  getDocumentFilterOptions,
  parseDocumentFilters,
  parsePage,
} from "@/lib/document-filters";
import { joinWithOr } from "@/lib/format";
import { studyYearLabels } from "@/lib/labels";
import type { Course } from "@/lib/types";
import { createPageMetadata, toCoursePath } from "@/lib/site";
import { toParamsReader } from "@/lib/url-filters";
import { poke } from "@/components/motion/play-props";

// Dữ liệu đọc xong mới trả về, nên slug lạ có đúng mã 404.
export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const course = await getCourseBySlug((await params).slug);
  if (course === null) return { title: "Không tìm thấy trang" };
  return createPageMetadata({
    title: course.name,
    description: `Đề thi, slide, lab và ghi chú môn ${course.name} (${course.code}).`,
    path: toCoursePath(course.slug),
  });
}

function describeCourse(course: Course): string {
  const years = getStudyYears(course).map((year) =>
    studyYearLabels[year].toLowerCase(),
  );
  const scope =
    course.scope === "VNU_COMMON"
      ? "Học phần chung ĐHQGHN · "
      : course.scope === "SHARED"
        ? "Học phần liên trường · "
        : "";
  const detail = scope + `${course.code}, ${course.credits} tín chỉ.`;
  return years.length === 0
    ? detail
    : `${detail} Thường học ở ${joinWithOr(years)}.`;
}

export default async function CoursePage({
  params,
  searchParams,
}: PageProps<"/courses/[slug]">) {
  const course = await getCourseBySlug((await params).slug);
  if (course === null) notFound();
  const courseSlug = course.slug;
  const reader = toParamsReader(await searchParams);
  const groups = await getDocumentGroups({ courseSlug });
  const page = parsePage(reader);
  const filters = parseDocumentFilters(
    reader,
    getDocumentFilterOptions(groups),
  );
  const documents = await getDocuments({
    courseSlug,
    ...filters,
    limit: page * DOCUMENTS_PER_PAGE,
  });
  const documentCount = countDocuments(groups);

  return (
    <>
      <PageBanner>
        <div className="course-head">
          <BookCover
            course={course}
            documentCount={documentCount}
            size="large"
          />
          <div className="min-w-0">
            <Link
              href="/courses"
              type="inherit"
              color="inherit"
              hasUnderline
              className="course-back"
            >
              Tất cả môn học
            </Link>
            <Heading level={1} type="display-1" className="course-title">
              {course.name}
            </Heading>
            <Text as="p" display="block" type="large" className="mt-3">
              {describeCourse(course)}
            </Text>
          </div>
        </div>
      </PageBanner>
      <div className="course-content">
        {documentCount === 0 ? (
          <section className="course-empty home-container">
            <div aria-hidden {...poke} className="course-empty-art">
              <CatPeek className="course-empty-cat" />
              <div className="course-empty-book">
                <span>{course.code}</span>
              </div>
            </div>
            <Heading level={2} type="display-3">
              Môn này chưa có tài liệu
            </Heading>
            <Text as="p" display="block">
              Góp tài liệu đầu tiên, hoặc gửi yêu cầu cho người học trước. Mỗi
              tài khoản gửi một lần cho mỗi môn.
            </Text>
            <HStack gap={2} wrap="wrap" hAlign="center" className="mt-4">
              <UploadButton
                size="lg"
                className="h-13 px-6.5"
                courseSlug={course.slug}
              />
              <RequestButton courseSlug={course.slug} />
            </HStack>
          </section>
        ) : (
          <>
            <section className="home-container">
              <VisuallyHidden>
                <Heading level={2}>Tài liệu của môn</Heading>
              </VisuallyHidden>
              <DocumentsFolder
                documents={documents}
                groups={groups}
                filters={filters}
                page={page}
                isSample={isSampleData}
              />
            </section>
            <section className="request-band home-container">
              <div>
                <Heading level={2}>Chưa thấy thứ bạn cần?</Heading>
                <Text as="p" display="block" className="mt-1">
                  Gửi yêu cầu để người học môn này biết còn thiếu gì. Mỗi tài
                  khoản gửi một lần cho mỗi môn.
                </Text>
              </div>
              <RequestButton courseSlug={course.slug} variant="primary" />
            </section>
          </>
        )}
      </div>
    </>
  );
}
