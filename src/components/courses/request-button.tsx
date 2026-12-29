"use client";

import { Button, type ButtonProps } from "@astryxdesign/core/Button";
import { useState, useSyncExternalStore } from "react";
import { useAccountGate } from "@/components/site/use-account-gate";
import { useProblemToast } from "@/components/site/use-problem-toast";
import { useDocumentRequest } from "@/lib/session/document-requests";

const hoverQuery = "(hover: hover) and (pointer: fine)";
function subscribeHover(notify: () => void) {
  const media = window.matchMedia(hoverQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

interface RequestButtonProps extends Pick<ButtonProps, "variant"> {
  courseSlug: string;
}

/** Khách được mời đăng nhập, tài khoản bị khóa đi theo luồng như khi tải lên. */
export function RequestButton({ courseSlug, variant }: RequestButtonProps) {
  const { isGuest, detour, openInvite, invite } = useAccountGate({
    title: "Đăng nhập để yêu cầu tài liệu",
    reason:
      "Đăng nhập bằng email VNU để gửi hoặc hủy yêu cầu. Mỗi tài khoản được tính một lần cho mỗi môn.",
  });
  const { hasRequested, toggleRequest } = useDocumentRequest(courseSlug);
  const canHover = useSyncExternalStore(
    subscribeHover,
    () => window.matchMedia(hoverQuery).matches,
    () => false,
  );
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reportProblem = useProblemToast();
  const send = () => {
    toggleRequest().catch((error: unknown) =>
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
  const showCancel = !canHover || hovered || focused;
  return (
    <Button
      {...shared}
      width={hasRequested ? "11em" : undefined}
      label={
        !hasRequested ? label : showCancel ? "Hủy yêu cầu" : "✓ Đã yêu cầu"
      }
      aria-label={hasRequested ? "Hủy yêu cầu" : label}
      aria-pressed={hasRequested}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={(event) =>
        setFocused(event.currentTarget.matches(":focus-visible"))
      }
      onBlur={() => setFocused(false)}
      onClick={send}
    />
  );
}
