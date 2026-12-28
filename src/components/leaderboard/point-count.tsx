import type { CSSProperties } from "react";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";

/** Số điểm chạy từ 0 lên khi hiện ra, bằng CSS, xem `.point-count`. */
export function PointCount({ points }: { points: number }) {
  return (
    <>
      <VisuallyHidden>{points}</VisuallyHidden>
      <span
        aria-hidden
        className="point-count"
        style={
          {
            "--points": points,
            "--digits": String(points).length,
          } as CSSProperties
        }
      />
    </>
  );
}
