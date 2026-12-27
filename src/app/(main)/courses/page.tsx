import { Suspense } from "react";
import type { Metadata } from "next";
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
import { schoolLabels } from "@/lib/labels";
import type { School } from "@/lib/types";

export const metadata: Metadata = {
  title: "Môn học",
  description:
    "Danh sách môn học trên VNUDocs, lọc theo tên, mã môn và năm thường học.",
};

function describeSchools([first, ...others]: School[]): string {
  if (first === undefined) return "";
  return others.length === 0
    ? ` của ${schoolLabels[first]}`
    : ` của ${others.length + 1} trường`;
}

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
          {courses.length} môn{describeSchools(schools)}. Giấy thò ra khỏi sách
          càng nhiều, môn đó càng nhiều tài liệu.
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
