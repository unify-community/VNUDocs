"use client";

import { useCallback, useState } from "react";
import { Avatar } from "@astryxdesign/core/Avatar";
import { getAvatarTone, type AvatarTone } from "@/lib/avatar";
import { schoolLabels } from "@/lib/labels";
import type { School } from "@/lib/types";
import { SchoolBadge, type SchoolBadgeSize } from "./school-badge";

export type UserAvatarSize = 32 | 48 | 72 | 96;

const badgeSizes: Record<UserAvatarSize, SchoolBadgeSize> = {
  32: 18,
  48: 22,
  72: 28,
  96: 40,
};

const toneClassNames: Record<AvatarTone, string> = {
  blue: "[--vnudocs-avatar-fill:var(--color-background-blue)]",
  pink: "[--vnudocs-avatar-fill:var(--color-background-pink)]",
  purple: "[--vnudocs-avatar-fill:var(--color-background-purple)]",
};

export interface UserAvatarProps {
  userId: string;
  nickname: string;
  avatarUrl: string | null;
  /** null khi chưa chọn trường, avatar không có logo. */
  school: School | null;
  size?: UserAvatarSize;
  /** "inherit" lấy màu nền từ --vnudocs-avatar-fill của phần tử cha. */
  tone?: "inherit";
  /** Bật khi nickname và trường đã có dạng chữ ngay bên cạnh, để không đọc lặp. */
  isDecorative?: boolean;
}

/** Không có ảnh hoặc ảnh lỗi thì hiện ký tự lấy từ nickname. */
export function UserAvatar({
  userId,
  nickname,
  avatarUrl,
  school,
  size = 48,
  tone,
  isDecorative = false,
}: UserAvatarProps) {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  // Ảnh có thể đã lỗi trước khi React kịp gắn onError của Avatar, nên phải kiểm
  // tra lại một lần khi thẻ ảnh xuất hiện.
  const checkImage = useCallback(
    (element: HTMLElement | null) => {
      const image = element?.querySelector("img[src]:not([data-nimg])");
      if (
        image instanceof HTMLImageElement &&
        image.complete &&
        image.naturalWidth === 0
      ) {
        setBrokenUrl(avatarUrl);
      }
    },
    [avatarUrl],
  );

  return (
    <Avatar
      ref={checkImage}
      src={avatarUrl === brokenUrl ? undefined : (avatarUrl ?? undefined)}
      name={nickname}
      alt={school === null ? nickname : `${nickname}, ${schoolLabels[school]}`}
      aria-hidden={isDecorative || undefined}
      size={size}
      tooltip={false}
      status={
        school !== null && (
          <SchoolBadge school={school} size={badgeSizes[size]} isDecorative />
        )
      }
      className={
        tone === "inherit" ? undefined : toneClassNames[getAvatarTone(userId)]
      }
    />
  );
}
