import type { SVGProps } from "react";
import { SleepingCat } from "./cats";

// Hình gốc trong docs/design/art/. Đổi nét thì sửa ở đó trước.
type IllustrationProps = SVGProps<SVGSVGElement>;

/** Môn học. */
export function CoursesBanner(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 330 210" aria-hidden data-poke="" {...props}>
      <g className="stack-book">
        <rect
          x="20"
          y="176"
          width="290"
          height="34"
          rx="5"
          fill="var(--vnudocs-violet)"
        />
        <rect
          x="20"
          y="176"
          width="12"
          height="34"
          rx="4"
          fill="var(--vnudocs-violet-deep)"
        />
      </g>
      <g className="stack-book">
        <rect
          x="38"
          y="142"
          width="250"
          height="34"
          rx="5"
          fill="var(--vnudocs-butter)"
        />
        <rect
          x="38"
          y="142"
          width="12"
          height="34"
          rx="4"
          fill="var(--vnudocs-butter-deep)"
        />
      </g>
      <g className="stack-book">
        <rect
          x="26"
          y="108"
          width="262"
          height="34"
          rx="5"
          fill="var(--vnudocs-coral)"
        />
        <rect
          x="26"
          y="108"
          width="12"
          height="34"
          rx="4"
          fill="var(--vnudocs-coral-deep)"
        />
      </g>
      <SleepingCat transform="translate(46 -4) scale(.95)" />
    </svg>
  );
}

/** Bảng xếp hạng. */
export function LeaderboardBanner(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 260 190" aria-hidden data-poke="confetti" {...props}>
      <g className="trophy">
        <path
          d="M84 34H176V78Q176 124 130 124T84 78Z"
          fill="var(--vnudocs-butter)"
        />
        <path
          d="M84 46H58Q56 92 96 96M176 46H202Q204 92 164 96"
          fill="none"
          stroke="var(--vnudocs-butter-deep)"
          strokeWidth="11"
        />
        <rect
          x="121"
          y="120"
          width="18"
          height="28"
          fill="var(--vnudocs-butter-deep)"
        />
        <path
          className="trophy-star"
          d="M130 52L137 68L154 69L141 80L145 97L130 88L115 97L119 80L106 69L123 68Z"
          fill="var(--color-background-card)"
        />
      </g>
      <rect
        x="92"
        y="146"
        width="76"
        height="16"
        rx="5"
        fill="var(--vnudocs-plum)"
      />
      <rect
        x="74"
        y="162"
        width="112"
        height="28"
        rx="5"
        fill="var(--vnudocs-violet)"
      />
      <path
        className="sparkle"
        d="M34 60l6 -14 6 14 14 6 -14 6 -6 14 -6 -14 -14 -6Z"
        fill="var(--vnudocs-coral)"
      />
      <path
        className="sparkle"
        d="M218 118l5 -11 5 11 11 5 -11 5 -5 11 -5 -11 -11 -5Z"
        fill="var(--vnudocs-coral)"
      />
    </svg>
  );
}
