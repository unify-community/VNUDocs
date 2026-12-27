import type { SVGProps } from "react";
import { SleepingCat } from "./cats";

// Hình gốc trong docs/design/art/. Đổi nét thì sửa ở đó trước.
type IllustrationProps = SVGProps<SVGSVGElement>;

/** Môn học. */
export function CoursesBanner(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 330 210" aria-hidden {...props}>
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
      <SleepingCat transform="translate(46 -4) scale(.95)" />
    </svg>
  );
}

/** Tìm kiếm. */
export function SearchBanner(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 260 180" aria-hidden {...props}>
      <g transform="rotate(-8 90 100)">
        <rect
          x="36"
          y="28"
          width="112"
          height="150"
          rx="8"
          fill="var(--color-background-card)"
        />
        <path
          d="M54 56H126M54 78H112M54 100H128M54 122H98"
          fill="none"
          stroke="var(--vnudocs-lilac)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <g transform="rotate(7 160 110)">
        <rect
          x="108"
          y="36"
          width="112"
          height="150"
          rx="8"
          fill="var(--vnudocs-butter-pale)"
        />
        <path
          d="M126 64H198M126 86H184M126 108H200"
          fill="none"
          stroke="var(--vnudocs-butter-deep)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <circle
        cx="176"
        cy="92"
        r="44"
        fill="var(--vnudocs-sky-soft)"
        stroke="var(--vnudocs-plum)"
        strokeWidth="11"
      />
      <path
        d="M210 126L240 158"
        fill="none"
        stroke="var(--vnudocs-plum)"
        strokeWidth="16"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M156 82Q164 68 180 68"
        fill="none"
        stroke="var(--color-background-card)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Bảng xếp hạng. */
export function LeaderboardBanner(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 260 190" aria-hidden {...props}>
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
        d="M130 52L137 68L154 69L141 80L145 97L130 88L115 97L119 80L106 69L123 68Z"
        fill="var(--color-background-card)"
      />
      <path
        d="M34 60l6 -14 6 14 14 6 -14 6 -6 14 -6 -14 -14 -6ZM218 118l5 -11 5 11 11 5 -11 5 -5 11 -5 -11 -11 -5Z"
        fill="var(--vnudocs-coral)"
      />
    </svg>
  );
}
