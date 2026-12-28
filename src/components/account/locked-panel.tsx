"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LoadingCopy } from "@/components/loading-copy";
import { ErrorMessage } from "@/components/site/error-message";
import { useSession } from "@/lib/session/session-provider";
import type { AccountLock } from "@/lib/types";
import { LockedCard } from "./locked-card";

/** Chỉ để khung chờ chiếm đúng chỗ, chữ bị che. */
const placeholderLock: AccountLock = {
  level: "temporary",
  reason: "Đang tải lý do",
  unlockAt: "2027-06-30T00:00:00+07:00",
};

export function LockedPanel({ isSample }: { isSample: boolean }) {
  const { status, isReady, hasFailed, retry, user, signOut } = useSession();
  const router = useRouter();
  const lock = status === "locked" ? user?.lock : null;
  const shouldLeave = isReady && !lock;

  useEffect(() => {
    if (shouldLeave) router.replace("/");
  }, [shouldLeave, router]);

  if (hasFailed) return <ErrorMessage onRetry={retry} />;
  if (!user || !lock) {
    return (
      <LoadingCopy>
        <LockedCard
          nickname=""
          lock={placeholderLock}
          isSample={isSample}
          onSignOut={signOut}
        />
      </LoadingCopy>
    );
  }
  return (
    <LockedCard
      nickname={user.nickname}
      lock={lock}
      isSample={isSample}
      onSignOut={signOut}
    />
  );
}
