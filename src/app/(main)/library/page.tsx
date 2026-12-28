import { Suspense } from "react";
import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import {
  LibraryPanel,
  LibraryPanelFallback,
} from "@/components/library/library-panel";
import { LibraryNotice } from "@/components/library/library-notice";
import { PageBanner } from "@/components/site/page-banner";
import { getCurrentRankingTerm, getDocuments, isSampleData } from "@/lib/data";

export const metadata: Metadata = {
  title: "Tủ tài liệu",
  robots: { index: false },
};

/** Chỉ có ở chế độ mẫu, vì phải đọc mọi tài liệu công khai. */
async function SampleLibrary() {
  const [documents, term] = await Promise.all([
    getDocuments(),
    getCurrentRankingTerm(),
  ]);
  const library = { documents, term, isSample: isSampleData };
  return (
    <Suspense fallback={<LibraryPanelFallback {...library} />}>
      <LibraryPanel {...library} />
    </Suspense>
  );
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
          {isSampleData ? <SampleLibrary /> : <LibraryNotice />}
        </div>
      </div>
    </>
  );
}
