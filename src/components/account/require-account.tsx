"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ErrorMessage } from "@/components/site/error-message";
import { getPageRedirect } from "@/lib/account-access";
import { useSession, type Session } from "@/lib/session/session-provider";
import type { User } from "@/lib/types";

export interface AccountPageProps {
  user: User;
  session: Session;
}

interface RequireAccountProps {
  /** Hiện khi chưa biết người xem là ai và trong lúc chuyển trang. */
  fallback: ReactNode;
  children: (props: AccountPageProps) => ReactNode;
}

/** Chỉ hiện nội dung cho người được mở trang. Phải nằm trong Suspense. */
export function RequireAccount({ fallback, children }: RequireAccountProps) {
  const session = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [hasOpened, setHasOpened] = useState(false);
  const { isReady, user } = session;
  const href = search === "" ? pathname : `${pathname}?${search}`;

  let redirect: string | undefined;
  if (isReady) {
    // Vừa đăng xuất ngay trên trang này thì về trang chủ, không mời đăng nhập.
    redirect =
      user === null && hasOpened ? "/" : getPageRedirect(session, href);
  }
  const canOpen = isReady && user !== null && redirect === undefined;
  if (canOpen && !hasOpened) setHasOpened(true);

  useEffect(() => {
    if (redirect !== undefined) router.replace(redirect);
  }, [redirect, router]);

  if (session.hasFailed) return <ErrorMessage onRetry={session.retry} />;
  return canOpen ? children({ user, session }) : fallback;
}
