import type { CSSProperties } from "react";

/** Điểm so với hạng nhất, từ 0 tới 1. CSS dùng để vẽ dải nền của dòng. */
export function getShareStyle(
  points: number,
  topPoints: number,
): CSSProperties {
  const share =
    topPoints > 0 ? Math.min(1, Math.max(0, points / topPoints)) : 0;
  return { "--share": share.toFixed(3) } as CSSProperties;
}
