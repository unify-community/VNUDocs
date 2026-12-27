"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { LoadingCopy } from "@/components/loading-copy";
import { PageBanner } from "@/components/site/page-banner";
import { TERMS_VERSION } from "@/lib/legal";
import type { Profile, ProfileDraft } from "@/lib/profile";
import { getSafeNext, withNext } from "@/lib/safe-next";
import {
  acceptTerms,
  saveProfile,
  type SetupStep,
} from "@/lib/session/account-setup";
import { useSession } from "@/lib/session/session-provider";
import type { User } from "@/lib/types";
import { LibraryCard } from "./library-card";
import { SetupForm } from "./setup-form";

const emptyDraft: ProfileDraft = {
  school: null,
  faculty: "",
  cohort: "",
  nickname: "",
  showOnLeaderboard: false,
};

const copy: Record<SetupStep, { title: string; description: string }> = {
  profile: {
    title: "Làm thẻ thư viện của bạn",
    description: "Mất chừng một phút. Đổi lại được trong Cài đặt.",
  },
  terms: {
    title: "Điều khoản đã thay đổi",
    description: `Bản mới là ${TERMS_VERSION}. Bạn đồng ý lại thì mới tải lên, vote, lưu, yêu cầu và báo cáo được. Hồ sơ của bạn giữ nguyên.`,
  },
};

interface SetupPageProps {
  step: SetupStep;
  /** null ở khung chờ, khi chưa biết người dùng là ai. */
  user: User | null;
  onDone: (profile: Profile | null) => void;
  onSignOut: () => void;
}

function SetupPage({ step, user, onDone, onSignOut }: SetupPageProps) {
  const [draft, setDraft] = useState(emptyDraft);
  const isProfileStep = step === "profile" || user === null;
  const shown = isProfileStep ? draft : user;

  return (
    <>
      <PageBanner>
        <Heading level={1} type="display-2" className="text-balance">
          {copy[step].title}
        </Heading>
        <Text as="p" display="block" type="large" className="mt-2 max-w-160">
          {copy[step].description}
        </Text>
      </PageBanner>
      <section className="setup-section">
        <div className="home-container setup-grid">
          <SetupForm
            draft={isProfileStep ? draft : null}
            onDraftChange={setDraft}
            onSubmit={onDone}
            onSignOut={onSignOut}
          />
          <LibraryCard
            id={user?.id ?? ""}
            avatarUrl={user?.avatarUrl ?? null}
            nickname={shown.nickname}
            school={shown.school}
            faculty={shown.faculty}
            cohort={shown.cohort}
          />
        </div>
      </section>
    </>
  );
}

const doNothing = () => undefined;

export function AccountSetupFallback() {
  return (
    <LoadingCopy>
      <SetupPage
        step="profile"
        user={null}
        onDone={doNothing}
        onSignOut={doNothing}
      />
    </LoadingCopy>
  );
}

export function AccountSetup() {
  const { isReady, user, setupStep, signOut } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = getSafeNext(searchParams.get("next"));
  const step =
    setupStep ?? (searchParams.get("reason") === "terms" ? "terms" : null);

  let redirect: string | null = null;
  if (isReady && user === null) redirect = withNext("/login", next);
  else if (isReady && step === null) redirect = next;

  useEffect(() => {
    if (redirect !== null) router.replace(redirect);
  }, [redirect, router]);

  if (user === null || step === null) return <AccountSetupFallback />;

  return (
    <SetupPage
      key={step}
      step={step}
      user={user}
      onDone={(profile) => {
        acceptTerms(user.id);
        if (profile !== null) saveProfile(user.id, profile);
        router.replace(next);
      }}
      onSignOut={signOut}
    />
  );
}
