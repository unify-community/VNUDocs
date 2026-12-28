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
  getSchoolsWithCourses,
  isSampleData,
} from "@/lib/data";
import { createPageMetadata } from "@/lib/site";

export const metadata = createPageMetadata({
  title: "Môn học",
  description:
    "Danh sách môn học trên VNUDocs, lọc theo tên, mã môn và năm thường học.",
  path: "/courses",
});

// Dữ liệu đọc lúc mở trang, nên không có khung dựng sẵn.
export const instant = false;

export default async function CoursesPage() {
  const [courses, documentCounts, schools] = await Promise.all([
    getCourses(),
    getPublishedDocumentCounts(),
    getSchoolsWithCourses(),
  ]);
  const list = { courses, documentCounts, isSample: isSampleData };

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
              <CourseSearchForm schools={schools} filters={{}} />
            </LoadingCopy>
          }
        >
          <CourseSearch schools={schools} />
        </Suspense>
      </PageBanner>
      <Suspense
        fallback={
          <LoadingCopy>
            <CourseGroupList {...list} filters={{}} />
          </LoadingCopy>
        }
      >
        <CourseGroups {...list} schools={schools} />
      </Suspense>
    </>
  );
}
