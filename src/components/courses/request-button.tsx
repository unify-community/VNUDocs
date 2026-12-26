"use client";

import { useState } from "react";
import { Button, type ButtonProps } from "@astryxdesign/core/Button";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { UploadInvite } from "@/components/site/upload-invite";
import { useDocumentRequest } from "@/lib/session/document-requests";
import { useSession } from "@/lib/session/session-provider";

interface RequestButtonProps extends Pick<ButtonProps, "variant"> {
  courseSlug: string;
}

/** Khách được mời đăng nhập, tài khoản bị khóa đi theo luồng như khi tải lên. */
export function RequestButton({ courseSlug, variant }: RequestButtonProps) {
  const { status } = useSession();
  const { hasRequested, sendRequest } = useDocumentRequest(courseSlug);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const label = "Yêu cầu tài liệu";
  const shared = { variant, size: "lg", className: "h-13 px-6.5" } as const;

  if (status === "locked") {
    return <Button {...shared} label={label} href="/account-locked" />;
  }
  if (status === "guest") {
    return (
      <>
        <Button
          {...shared}
          label={label}
          aria-haspopup="dialog"
          onClick={() => setIsInviteOpen(true)}
        />
        <UploadInvite
          isOpen={isInviteOpen}
          onOpenChange={setIsInviteOpen}
          title="Đăng nhập để yêu cầu tài liệu"
        >
          Yêu cầu phải gắn với tài khoản email VNU, mỗi tài khoản gửi một lần
          cho mỗi môn. Xem và tải xuống không cần đăng nhập.
        </UploadInvite>
      </>
    );
  }
  return (
    <>
      <Button
        {...shared}
        label={hasRequested ? "Đã gửi yêu cầu" : label}
        isDisabled={hasRequested}
        onClick={sendRequest}
      />
      <VisuallyHidden>
        <span role="status">{hasRequested && "Đã gửi yêu cầu"}</span>
      </VisuallyHidden>
    </>
  );
}
