import { Suspense } from "react";
import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { CatWalk } from "@/components/illustrations/cats";
import { LoadingCopy } from "@/components/loading-copy";
import {
  ClotheslineList,
  Clotheslines,
} from "@/components/new-documents/clotheslines";
import {
  TypeFilter,
  TypeFilterControl,
} from "@/components/new-documents/type-filter";
import { PageBanner } from "@/components/site/page-banner";
import { getDocuments, isSampleData } from "@/lib/data";
import {
  COURSES_PER_MONTH,
  groupByApprovedMonth,
  RECENT_MONTHS,
} from "@/lib/new-documents";

export const metadata: Metadata = {
  title: "Tài liệu mới",
  description: "Tài liệu được duyệt trong các tháng gần đây trên VNUDocs.",
};

export default async function NewDocumentsPage() {
  const months = groupByApprovedMonth(await getDocuments()).slice(
    0,
    RECENT_MONTHS,
  );
  return (
    <>
      <PageBanner art={<CatWalk className="walking-cat" />}>
        <Heading level={1} type="display-1" className="banner-title">
          Tài liệu mới
        </Heading>
        <Text as="p" display="block" type="large" className="mt-2">
          {RECENT_MONTHS} tháng gần đây, mỗi tháng tối đa {COURSES_PER_MONTH}{" "}
          môn vừa có tài liệu mới.
          {isSampleData && " Dữ liệu mẫu."}
        </Text>
        <Suspense
          fallback={
            <LoadingCopy>
              <TypeFilterControl />
            </LoadingCopy>
          }
        >
          <TypeFilter />
        </Suspense>
      </PageBanner>
      <div className="months-section">
        <div className="home-container">
          <Suspense
            fallback={
              <LoadingCopy>
                <ClotheslineList months={months} />
              </LoadingCopy>
            }
          >
            <Clotheslines months={months} />
          </Suspense>
        </div>
      </div>
    </>
  );
}
