import { Suspense } from "react";
import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import {
  DisputePanel,
  DisputePanelFallback,
} from "@/components/disputes/dispute-panel";
import { LibraryNotice } from "@/components/library/library-notice";
import { isSampleData } from "@/lib/data";

// Khung trang giống nhau với mọi mã, nội dung hồ sơ chỉ có ở phiên của người
// xem. Mã chưa dựng sẵn thì dựng tĩnh ở lần mở đầu tiên.
export const ensureStatic = "navigation";
export const instant = false;

// Next cần ít nhất một mã để dựng thử lúc build.
export function generateStaticParams() {
  return [{ id: "ho-so" }];
}

export const metadata: Metadata = {
  title: "Hồ sơ tranh chấp",
  robots: { index: false },
};

export default async function DisputePage({
  params,
}: PageProps<"/library/disputes/[id]">) {
  const { id } = await params;
  return (
    <div className="document-page">
      <div className="home-container">
        <Link
          href="/library"
          type="inherit"
          color="inherit"
          hasUnderline
          className="course-back"
        >
          Tủ tài liệu
        </Link>
        <Heading level={1} type="display-1" className="banner-title">
          Hồ sơ tranh chấp
        </Heading>
        {isSampleData ? (
          <Suspense fallback={<DisputePanelFallback />}>
            <DisputePanel id={decodeURIComponent(id)} isSample />
          </Suspense>
        ) : (
          <LibraryNotice />
        )}
      </div>
    </div>
  );
}
