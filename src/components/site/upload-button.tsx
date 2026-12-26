"use client";

import { useState, type ReactNode } from "react";
import { Button, type ButtonProps } from "@astryxdesign/core/Button";
import { useSession, type SessionStatus } from "@/lib/session/session-provider";
import { UploadInvite } from "./upload-invite";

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
    invite: <UploadInvite isOpen={isOpen} onOpenChange={setIsOpen} />,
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
