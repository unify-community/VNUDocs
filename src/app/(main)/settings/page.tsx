import { Suspense } from "react";
import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import {
  SettingsPanel,
  SettingsPanelFallback,
} from "@/components/settings/settings-panel";
import { PageBanner } from "@/components/site/page-banner";
import { isSampleData } from "@/lib/data";

export const metadata: Metadata = {
  title: "Cài đặt",
  robots: { index: false },
};

export default function SettingsPage() {
  return (
    <>
      <PageBanner>
        <Heading level={1} type="display-1" className="banner-title">
          Cài đặt
        </Heading>
        <Text as="p" display="block" type="large" className="mt-2">
          Hồ sơ, bảng xếp hạng và dữ liệu cá nhân.
          {isSampleData && " Dữ liệu mẫu."}
        </Text>
      </PageBanner>
      <div className="setup-section settings-page">
        <div className="home-container">
          <Suspense fallback={<SettingsPanelFallback />}>
            <SettingsPanel isSample={isSampleData} />
          </Suspense>
        </div>
      </div>
    </>
  );
}
