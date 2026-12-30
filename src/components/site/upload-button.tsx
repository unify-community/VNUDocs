"use client";

import { Button, type ButtonProps } from "@astryxdesign/core/Button";
import { UploadIcon } from "@/themes/vnudocs/icons";
import { useAccountGate } from "./use-account-gate";

export const uploadLabel = "Tải tài liệu lên";

/** Khách không có trang đích mà thấy hộp thoại mời đăng nhập. */
export function useUpload(courseSlug?: string) {
  const { isGuest, detour, openInvite, invite } = useAccountGate({
    title: "Đăng nhập để nhận điểm đóng góp",
    reason:
      "Tài liệu tải lên phải gắn với tài khoản email VNU và có điểm khi được duyệt. Xem và tải xuống không cần đăng nhập.",
  });
  const page =
    courseSlug === undefined ? "/upload" : `/upload?course=${courseSlug}`;
  return {
    href: isGuest ? undefined : (detour ?? page),
    openInvite,
    invite,
  };
}

export function UploadButton({
  size,
  className,
  courseSlug,
}: Pick<ButtonProps, "size" | "className"> & {
  /** Môn được điền sẵn ở trang tải lên. */
  courseSlug?: string;
}) {
  const { href, openInvite, invite } = useUpload(courseSlug);
  return (
    <>
      <Button
        variant="primary"
        label={uploadLabel}
        icon={<UploadIcon className="size-5" />}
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
