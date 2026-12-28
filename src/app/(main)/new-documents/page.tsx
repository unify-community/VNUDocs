import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { MonthList } from "@/components/new-documents/month-list";
import { TypeFilter } from "@/components/new-documents/type-filter";
import { WalkingCat } from "@/components/new-documents/walking-cat";
import { PageBanner } from "@/components/site/page-banner";
import { getRecentDocuments, isSampleData } from "@/lib/data";
import { groupByApprovedMonth, parseType } from "@/lib/new-documents";
import { createPageMetadata } from "@/lib/site";
import { toParamsReader } from "@/lib/url-filters";

// Dữ liệu đọc lúc mở trang, nên không có khung dựng sẵn.
export const instant = false;

export const metadata = createPageMetadata({
  title: "Tài liệu mới",
  description: "Tài liệu được duyệt trong các tháng gần đây trên VNUDocs.",
  path: "/new-documents",
});

export default async function NewDocumentsPage({
  searchParams,
}: PageProps<"/new-documents">) {
  const type = parseType(toParamsReader(await searchParams));
  const months = groupByApprovedMonth(await getRecentDocuments(type));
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
        <TypeFilter type={type} />
      </PageBanner>
      <div className="months-section">
        <div className="home-container">
          <MonthList months={months} type={type} />
        </div>
      </div>
    </>
  );
}
