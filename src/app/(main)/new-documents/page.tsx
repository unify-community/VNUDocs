import { Suspense } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { LoadingCopy } from "@/components/loading-copy";
import { MonthList, RecentMonths } from "@/components/new-documents/month-list";
import {
  TypeFilter,
  TypeFilterControl,
} from "@/components/new-documents/type-filter";
import { WalkingCat } from "@/components/new-documents/walking-cat";
import { PageBanner } from "@/components/site/page-banner";
import { getDocuments, isSampleData } from "@/lib/data";
import { groupByApprovedMonth, RECENT_MONTHS } from "@/lib/new-documents";
import { createPageMetadata } from "@/lib/site";

export const metadata = createPageMetadata({
  title: "Tài liệu mới",
  description: "Tài liệu được duyệt trong các tháng gần đây trên VNUDocs.",
  path: "/new-documents",
});

export default async function NewDocumentsPage() {
  const months = groupByApprovedMonth(await getDocuments()).slice(
    0,
    RECENT_MONTHS,
  );
  return (
    <>
      <PageBanner art={<WalkingCat />}>
        <Heading level={1} type="display-1" className="banner-title">
          Tài liệu mới
        </Heading>
        <Text as="p" display="block" type="large" className="mt-2">
          Tài liệu vừa duyệt trong ba tháng gần đây.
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
                <MonthList months={months} />
              </LoadingCopy>
            }
          >
            <RecentMonths months={months} />
          </Suspense>
        </div>
      </div>
    </>
  );
}
