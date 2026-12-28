"use client";

import { Button, type ButtonProps } from "@astryxdesign/core/Button";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { useAccountGate } from "@/components/site/use-account-gate";
import { useProblemToast } from "@/components/site/use-problem-toast";
import { useDocumentRequest } from "@/lib/session/document-requests";

interface RequestButtonProps extends Pick<ButtonProps, "variant"> {
  courseSlug: string;
}

/** Khách được mời đăng nhập, tài khoản bị khóa đi theo luồng như khi tải lên. */
export function RequestButton({ courseSlug, variant }: RequestButtonProps) {
  const { isGuest, detour, openInvite, invite } = useAccountGate({
    title: "Đăng nhập để yêu cầu tài liệu",
    reason:
      "Yêu cầu phải gắn với tài khoản email VNU, mỗi tài khoản gửi một lần cho mỗi môn. Xem và tải xuống không cần đăng nhập.",
  });
  const { hasRequested, sendRequest } = useDocumentRequest(courseSlug);
  const reportProblem = useProblemToast();
  const send = () => {
    sendRequest().catch((error: unknown) =>
      reportProblem(error, `request-${courseSlug}`),
    );
  };
  const label = "Yêu cầu tài liệu";
  const shared = { variant, size: "lg", className: "h-13 px-6.5" } as const;

  if (detour !== undefined) {
    return <Button {...shared} label={label} href={detour} />;
  }
  if (isGuest) {
    return (
      <>
        <Button
          {...shared}
          label={label}
          aria-haspopup="dialog"
          onClick={openInvite}
        />
        {invite}
      </>
    );
  }
  return (
    <>
      <Button
        {...shared}
        label={hasRequested ? "Đã gửi yêu cầu" : label}
        isDisabled={hasRequested}
        onClick={send}
      />
      <VisuallyHidden>
        <span role="status">{hasRequested && "Đã gửi yêu cầu"}</span>
      </VisuallyHidden>
    </>
  );
}
