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

export const metadata: Metadata = {
  title: "Tài liệu mới",
  description: "Tài liệu vừa được duyệt trên VNUDocs, xếp theo từng tháng.",
};

export default async function NewDocumentsPage() {
  const documents = await getDocuments();
  return (
    <>
      <PageBanner art={<CatWalk className="walking-cat" />}>
        <Heading level={1} type="display-1" className="banner-title">
          Tài liệu mới
        </Heading>
        <Text as="p" display="block" type="large" className="mt-2">
          Vừa được duyệt, treo lên dây theo từng tháng.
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
                <ClotheslineList documents={documents} />
              </LoadingCopy>
            }
          >
            <Clotheslines documents={documents} />
          </Suspense>
        </div>
      </div>
    </>
  );
}
