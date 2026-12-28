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

async function SampleLibrary() {
  const [documents, term] = await Promise.all([
    getDocuments(),
    getCurrentRankingTerm(),
  ]);
  return <LibraryPanel sample={{ documents, term }} />;
}

export default function LibraryPage() {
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
          <Suspense fallback={<LibraryPanelFallback />}>
            {/* Tài khoản thật đọc mọi thứ ở trình duyệt, theo phiên. */}
            {isSampleData ? <SampleLibrary /> : <LibraryPanel sample={null} />}
          </Suspense>
        </div>
      </div>
    </>
  );
}
