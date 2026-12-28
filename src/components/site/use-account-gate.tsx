"use client";

import { useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useToast } from "@astryxdesign/core/Toast";
import { getActionDetour } from "@/lib/account-access";
import { useSession } from "@/lib/session/session-provider";
import { LoginInvite } from "./login-invite";

interface AccountGateOptions {
  title: string;
  /** Lý do việc này cần tài khoản. */
  reason: string;
  alternative?: { label: string; href: string };
}

export interface AccountGate {
  isGuest: boolean;
  /** Trang phải qua trước: tài khoản bị khóa hoặc chưa thiết lập xong. */
  detour: string | undefined;
  openInvite: () => void;
  /** Chỉ chạy việc cần tài khoản khi người dùng được phép. */
  guard: (action: () => void) => void;
  /** Render ngoài menu và navbar, vì cửa sổ nổi không nằm trong kính khác. */
  invite: ReactNode;
}

/** Cổng chung cho mọi việc cần tài khoản: tải lên, vote, lưu, yêu cầu, báo cáo. */
export function useAccountGate({
  title,
  reason,
  alternative,
}: AccountGateOptions): AccountGate {
  const session = useSession();
  const router = useRouter();
  const showToast = useToast();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const isGuest = session.status === "guest";
  const detour = getActionDetour(session, pathname);
  const openInvite = () => {
    if (session.isReady) {
      setIsOpen(true);
    } else if (session.hasFailed) {
      showToast({
        type: "error",
        body: "Chưa tải được tài khoản của bạn. Đang thử lại, chờ một chút rồi bấm lần nữa.",
        uniqueID: "account-failed",
      });
      session.retry();
    }
  };

  return {
    isGuest,
    detour,
    openInvite,
    guard: (action) => {
      if (isGuest) openInvite();
      else if (detour !== undefined) router.push(detour);
      else action();
    },
    invite: (
      <LoginInvite
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        title={title}
        alternative={alternative}
      >
        {reason}
      </LoginInvite>
    ),
  };
}
