import { Suspense } from "react";
import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { PageBanner } from "@/components/site/page-banner";
import {
  UploadPanel,
  UploadPanelFallback,
} from "@/components/upload/upload-panel";
import { getCourses, getStudyTerms } from "@/lib/data";
import { APPROVED_DOCUMENT_POINTS } from "@/lib/scoring";

export const metadata: Metadata = {
  title: "Tải tài liệu lên",
  robots: { index: false },
};

// Dữ liệu đọc lúc mở trang, nên không có khung dựng sẵn.
export const instant = false;

const forbidden = [
  "Đề thi đang diễn ra hoặc bảo mật",
  "Sách, giáo trình có bản quyền",
  "Slide chưa được giảng viên cho phép",
  "Tài liệu có họ tên, mã sinh viên, điểm của người khác",
];

export default async function UploadPage() {
  const [courses, studyTerms] = await Promise.all([
    getCourses(),
    getStudyTerms(),
  ]);
  const form = { courses, studyTerms };
  return (
    <>
      <PageBanner>
        <Heading level={1} type="display-1" className="banner-title">
          Tải tài liệu lên
        </Heading>
        <Text as="p" display="block" type="large" className="mt-2">
          Tài liệu được duyệt trước khi hiện công khai. Duyệt xong bạn được{" "}
          {APPROVED_DOCUMENT_POINTS} điểm.
        </Text>
      </PageBanner>
      <div className="setup-section">
        <div className="home-container upload-grid">
          <Suspense fallback={<UploadPanelFallback {...form} />}>
            <UploadPanel {...form} />
          </Suspense>
          <section className="upload-limits">
            <Heading level={2} className="upload-heading">
              Không đăng được
            </Heading>
            <ul>
              {forbidden.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <Text as="p" display="block" className="upload-retention">
              Bị từ chối thì tệp được giữ 30 ngày để bạn sửa và gửi lại.
            </Text>
          </section>
        </div>
      </div>
    </>
  );
}
