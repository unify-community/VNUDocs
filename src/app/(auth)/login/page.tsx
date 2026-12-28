import { Suspense } from "react";
import { LoginCard, LoginPanel } from "@/components/account/login-panel";
import { LoginShelf } from "@/components/account/login-shelf";
import { LoadingCopy } from "@/components/loading-copy";
import { PageBanner } from "@/components/site/page-banner";
import { createPageMetadata } from "@/lib/site";

export const metadata = createPageMetadata({
  title: "Đăng nhập",
  description:
    "Đăng nhập VNUDocs bằng email VNU để đóng góp, bình chọn và yêu cầu tài liệu.",
  path: "/login",
});

export default function LoginPage() {
  return (
    <PageBanner after={<LoginShelf />}>
      <Suspense
        fallback={
          <LoadingCopy>
            <LoginCard />
          </LoadingCopy>
        }
      >
        <LoginPanel />
      </Suspense>
    </PageBanner>
  );
}
