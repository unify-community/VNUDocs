"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { LoadingCopy } from "@/components/loading-copy";
import { ErrorMessage } from "@/components/site/error-message";
import { PageBanner } from "@/components/site/page-banner";
import { getErrorMessage } from "@/lib/api-error";
import { TERMS_VERSION } from "@/lib/legal";
import type { Profile } from "@/lib/profile";
import { getSafeNext, withNext } from "@/lib/safe-next";
import type { SetupStep } from "@/lib/session/account-setup";
import { useSession } from "@/lib/session/session-provider";
import type { User } from "@/lib/types";
import { LibraryCard } from "./library-card";
import { emptyDraft } from "./profile-fields";
import { SetupForm } from "./setup-form";

type SetupReason = SetupStep | "withdrawn";

const copy: Record<SetupReason, { title: string; description: string }> = {
  profile: {
    title: "Làm thẻ thư viện của bạn",
    description: "Mất chừng một phút. Đổi lại được trong Cài đặt.",
  },
  terms: {
    title: "Điều khoản đã thay đổi",
    description: `Bản ${TERMS_VERSION} nói rõ VNUDocs chỉ là bên đứng giữa, người đăng tự chịu trách nhiệm và tự xử lý nếu tài liệu có vấn đề. Bạn đồng ý lại thì mới tải lên, vote, lưu, yêu cầu và báo cáo được. Hồ sơ của bạn giữ nguyên.`,
  },
  withdrawn: {
    title: "Đồng ý lại để dùng tiếp",
    description:
      "Bạn đã rút đồng ý, nên chưa tải lên, vote, lưu, yêu cầu và báo cáo được. Hồ sơ của bạn giữ nguyên.",
  },
};

interface SetupPageProps {
  step: SetupStep;
  hasWithdrawnConsent: boolean;
  /** null ở khung chờ, khi chưa biết người dùng là ai. */
  user: User | null;
  /** Báo lỗi thì trang giữ nguyên phần đã nhập. */
  onDone: (profile: Profile | null) => Promise<void>;
  onSignOut: () => void;
}

function SetupPage({
  step,
  hasWithdrawnConsent,
  user,
  onDone,
  onSignOut,
}: SetupPageProps) {
  const [draft, setDraft] = useState(emptyDraft);
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState("");

  const send = async (profile: Profile | null) => {
    if (isSending) return;
    setProblem("");
    setIsSending(true);
    try {
      await onDone(profile);
    } catch (error) {
      setProblem(getErrorMessage(error));
      setIsSending(false);
    }
  };
  const isProfileStep = step === "profile" || user === null;
  const shown = isProfileStep ? draft : user;
  const { title, description } =
    copy[step === "terms" && hasWithdrawnConsent ? "withdrawn" : step];

  return (
    <>
      <PageBanner>
        <Heading level={1} type="display-2" className="text-balance">
          {title}
        </Heading>
        <Text as="p" display="block" type="large" className="mt-2 max-w-160">
          {description}
        </Text>
      </PageBanner>
      <section className="setup-section">
        <div className="home-container setup-grid">
          <SetupForm
            draft={isProfileStep ? draft : null}
            onDraftChange={setDraft}
            isSending={isSending}
            problem={problem}
            onSubmit={(profile) => void send(profile)}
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
const sendNothing = async () => undefined;

export function AccountSetupFallback() {
  return (
    <LoadingCopy>
      <SetupPage
        step="profile"
        hasWithdrawnConsent={false}
        user={null}
        onDone={sendNothing}
        onSignOut={doNothing}
      />
    </LoadingCopy>
  );
}

export function AccountSetup() {
  const session = useSession();
  const { isReady, user, setupStep, hasWithdrawnConsent, signOut } = session;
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

  if (session.hasFailed) return <ErrorMessage onRetry={session.retry} />;
  if (user === null || step === null) return <AccountSetupFallback />;

  return (
    <SetupPage
      key={step}
      step={step}
      hasWithdrawnConsent={hasWithdrawnConsent}
      user={user}
      onDone={async (profile) => {
        await session.completeSetup(profile);
        router.replace(next);
      }}
      onSignOut={signOut}
    />
  );
}
