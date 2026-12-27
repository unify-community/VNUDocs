"use client";

import { Button, type ButtonProps } from "@astryxdesign/core/Button";
import { useAccountGate } from "./use-account-gate";

export const uploadLabel = "Tải tài liệu lên";

/** Khách không có trang đích mà thấy hộp thoại mời đăng nhập. */
export function useUpload() {
  const { isGuest, detour, openInvite, invite } = useAccountGate({
    title: "Đăng nhập để nhận điểm đóng góp",
    reason:
      "Tài liệu tải lên phải gắn với tài khoản email VNU và có điểm khi được duyệt. Xem và tải xuống không cần đăng nhập.",
  });
  return {
    href: isGuest ? undefined : (detour ?? "/upload"),
    openInvite,
    invite,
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
