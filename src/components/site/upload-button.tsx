"use client";

import { useState, type ReactNode } from "react";
import { Button, type ButtonProps } from "@astryxdesign/core/Button";
import { useSession, type SessionStatus } from "@/lib/session/session-provider";
import { LoginInvite } from "./login-invite";

export const uploadLabel = "Tải tài liệu lên";

/** Khách không có trang đích mà thấy hộp thoại mời đăng nhập. */
const uploadHrefs: Record<SessionStatus, string | undefined> = {
  guest: undefined,
  active: "/upload",
  locked: "/account-locked",
};

/** Luồng tải lên theo vai. Nơi dùng phải render `invite` ngoài menu và navbar. */
export function useUpload(): {
  href: string | undefined;
  openInvite: () => void;
  invite: ReactNode;
} {
  const { status } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  return {
    href: uploadHrefs[status],
    openInvite: () => setIsOpen(true),
    invite: (
      <LoginInvite
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        title="Đăng nhập để nhận điểm đóng góp"
      >
        Tài liệu tải lên phải gắn với tài khoản email VNU và có điểm khi được
        duyệt. Xem và tải xuống không cần đăng nhập.
      </LoginInvite>
    ),
  };
}

export function UploadButton({
  size,
  className,
}: Pick<ButtonProps, "size" | "className">) {
  const { href, openInvite, invite } = useUpload();
  return (
    <>
      <Button
        variant="primary"
        label={uploadLabel}
        size={size}
        className={className}
        {...(href === undefined
          ? { onClick: openInvite, "aria-haspopup": "dialog" }
          : { href })}
      />
      {invite}
    </>
  );
}
