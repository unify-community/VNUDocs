import type { Metadata } from "next";
import { LockedPanel } from "@/components/account/locked-panel";
import { PageBanner } from "@/components/site/page-banner";
import { isSampleData } from "@/lib/data";

export const metadata: Metadata = {
  title: "Tài khoản bị khóa",
  description: "Mức khóa, lý do và cách gửi khiếu nại.",
};

export default function AccountLockedPage() {
  return (
    <PageBanner>
      <LockedPanel isSample={isSampleData} />
    </PageBanner>
  );
}
