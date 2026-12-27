import { Suspense } from "react";
import type { Metadata } from "next";
import {
  AccountSetup,
  AccountSetupFallback,
} from "@/components/account/account-setup";

export const metadata: Metadata = {
  title: "Thiết lập tài khoản",
  description: "Chọn trường, đặt nickname và đồng ý với điều khoản.",
};

export default function OnboardingPage() {
  return (
    <Suspense fallback={<AccountSetupFallback />}>
      <AccountSetup />
    </Suspense>
  );
}
