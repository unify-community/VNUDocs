import { Suspense } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { LoadingCopy } from "@/components/loading-copy";
import { PageBanner } from "@/components/site/page-banner";
import { EmailGuide } from "@/components/takedown/email-guide";
import { ProcessCard } from "@/components/takedown/process-card";
import { TakedownForm } from "@/components/takedown/takedown-form";
import { getDocuments } from "@/lib/data";
import { createPageMetadata } from "@/lib/site";

export const metadata = createPageMetadata({
  title: "Yêu cầu gỡ bỏ tài liệu",
  description:
    "Gửi yêu cầu gỡ một tài liệu vì bản quyền hoặc vi phạm khẩn cấp. Ai cũng gửi được, không cần đăng nhập.",
  path: "/takedown",
});

/** Chưa có API nhận hồ sơ thì không mời người ta điền thông tin cá nhân. */
const canReceiveRequests = process.env.NODE_ENV === "development";

async function RequestForm() {
  const documentIds = (await getDocuments()).map(({ id }) => id);
  return (
    <Suspense
      fallback={
        <LoadingCopy>
          <div className="account-card takedown-loading" />
        </LoadingCopy>
      }
    >
      <TakedownForm documentIds={documentIds} />
    </Suspense>
  );
}

export default function TakedownPage() {
  return (
    <>
      <PageBanner>
        <Heading level={1} type="display-1" className="banner-title">
          Yêu cầu gỡ bỏ tài liệu
        </Heading>
        <Text as="p" display="block" type="large" className="mt-2">
          Ai cũng gửi được, không cần đăng nhập.
        </Text>
      </PageBanner>
      <div className="setup-section">
        <div className="home-container takedown-grid">
          {canReceiveRequests ? <RequestForm /> : <EmailGuide />}
          <ProcessCard />
        </div>
      </div>
    </>
  );
}
