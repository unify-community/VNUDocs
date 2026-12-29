import { Suspense } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import {
  CourseGroupList,
  CourseGroups,
} from "@/components/courses/course-groups";
import {
  CourseSearch,
  CourseSearchForm,
} from "@/components/courses/course-search";
import { LoadingCopy } from "@/components/loading-copy";
import { CoursesBanner } from "@/components/illustrations/banners";
import { PageBanner } from "@/components/site/page-banner";
import {
  getCourses,
  getPublishedDocumentCounts,
  isSampleData,
} from "@/lib/data";
import { getSchoolShelves, mergeCommonCourses } from "@/lib/course-filters";
import { createPageMetadata } from "@/lib/site";

export const metadata = createPageMetadata({
  title: "Môn học",
  description:
    "Danh sách môn học trên VNUDocs, lọc theo trường, tên, mã môn và năm thường học.",
  path: "/courses",
});

// Dữ liệu đọc lúc mở trang, nên không có khung dựng sẵn.
export const instant = false;

import { coursePage } from "@/lib/course-page";
import { toParamsReader } from "@/lib/url-filters";
import { parseCourseFilters } from "@/lib/course-filters";
export default async function CoursesPage({
  searchParams,
}: PageProps<"/courses">) {
  const [courses, documentCounts] = await Promise.all([
    getCourses(),
    getPublishedDocumentCounts(),
  ]);
  const shelves = getSchoolShelves(courses);
  const schools = shelves.map(({ school }) => school);
  const search = { shelves, courseCount: mergeCommonCourses(courses).length };
  const filters = parseCourseFilters(
    toParamsReader(await searchParams),
    schools,
  );
  const list = {
    initial: coursePage(courses, documentCounts, filters),
    filters,
    isSample: isSampleData,
  };

  return (
    <>
      <PageBanner art={<CoursesBanner className="banner-courses" />}>
        <Heading level={1} type="display-1" className="banner-title">
          Môn học
        </Heading>
        <Text as="p" display="block" type="large" className="mt-2">
          Chọn một cuốn để xem đề thi, slide, bài lab và ghi chú của môn đó.
        </Text>
        <Suspense
          fallback={
            <LoadingCopy>
              <CourseSearchForm {...search} filters={{}} />
            </LoadingCopy>
          }
        >
          <CourseSearch {...search} />
        </Suspense>
      </PageBanner>
      <Suspense
        fallback={
          <LoadingCopy>
            <CourseGroupList {...list} />
          </LoadingCopy>
        }
      >
        <CourseGroups {...list} schools={schools} />
      </Suspense>
    </>
  );
}
