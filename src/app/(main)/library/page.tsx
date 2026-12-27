import { Suspense } from "react";
import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import {
  LibraryPanel,
  LibraryPanelFallback,
} from "@/components/library/library-panel";
import { PageBanner } from "@/components/site/page-banner";
import { getCurrentRankingTerm, getDocuments, isSampleData } from "@/lib/data";

export const metadata: Metadata = {
  title: "Tủ tài liệu",
  robots: { index: false },
};

export default async function LibraryPage() {
  const [documents, term] = await Promise.all([
    getDocuments(),
    getCurrentRankingTerm(),
  ]);
  const library = { documents, term, isSample: isSampleData };
  return (
    <>
      <PageBanner>
        <Heading level={1} type="display-1" className="banner-title">
          Tủ tài liệu
        </Heading>
        <Text as="p" display="block" type="large" className="mt-2">
          Tài liệu bạn đã góp và đã lưu.
        </Text>
      </PageBanner>
      <div className="setup-section">
        <div className="home-container">
          <Suspense fallback={<LibraryPanelFallback {...library} />}>
            <LibraryPanel {...library} />
          </Suspense>
        </div>
      </div>
    </>
  );
}
