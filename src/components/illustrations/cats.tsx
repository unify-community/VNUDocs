import type { SVGProps } from "react";

// Hình gốc trong docs/design/art/. Đổi nét thì sửa ở đó trước.
type IllustrationProps = SVGProps<SVGSVGElement>;

/** Đầu mèo mở mắt, gốc tọa độ ở giữa mặt. */
export function CatHead(props: SVGProps<SVGGElement>) {
  return (
    <g {...props}>
      <path
        d="M-37 -4L-33 -42Q-32 -47 -27 -44L-6 -27ZM37 -4L33 -42Q32 -47 27 -44L6 -27Z"
        fill="var(--vnudocs-plum)"
      />
      <path
        d="M-30 -20L-28 -34L-16 -26ZM30 -20L28 -34L16 -26Z"
        fill="var(--vnudocs-coral-deep)"
      />
      <ellipse cx="0" cy="2" rx="40" ry="32" fill="var(--vnudocs-plum)" />
      <ellipse cx="-15" cy="2" rx="8.5" ry="9.5" fill="var(--vnudocs-butter)" />
      <ellipse cx="15" cy="2" rx="8.5" ry="9.5" fill="var(--vnudocs-butter)" />
      <ellipse cx="-14" cy="3" rx="4" ry="7" fill="var(--color-accent)" />
      <ellipse cx="16" cy="3" rx="4" ry="7" fill="var(--color-accent)" />
      <circle cx="-12.5" cy="0" r="1.8" fill="var(--color-background-card)" />
      <circle cx="17.5" cy="0" r="1.8" fill="var(--color-background-card)" />
      <path d="M-4.5 13H4.5L0 18Z" fill="var(--vnudocs-coral)" />
      <path
        d="M0 18Q-4 24 -9 21M0 18Q4 24 9 21"
        fill="none"
        stroke="var(--vnudocs-lilac)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </g>
  );
}

/** Mèo ló đầu. */
export function CatPeek(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 130 66" aria-hidden {...props}>
      <CatHead transform="translate(65 48)" />
      <ellipse cx="18" cy="62" rx="14" ry="9" fill="var(--vnudocs-plum)" />
      <ellipse cx="112" cy="62" rx="14" ry="9" fill="var(--vnudocs-plum)" />
    </svg>
  );
}

/** Mèo ngồi chờ. */
export function CatSit(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 170 214" aria-hidden {...props}>
      <path
        d="M118 188C168 196 166 142 146 128"
        fill="none"
        stroke="var(--vnudocs-plum-fur)"
        strokeWidth="15"
        strokeLinecap="round"
      />
      <path
        d="M38 206C26 150 46 88 80 88S134 150 122 206Z"
        fill="var(--vnudocs-plum)"
      />
      <path
        d="M66 206C58 168 66 132 80 132S102 168 94 206Z"
        fill="var(--vnudocs-plum-fur)"
      />
      <ellipse cx="58" cy="204" rx="17" ry="8" fill="var(--vnudocs-plum)" />
      <ellipse cx="102" cy="204" rx="17" ry="8" fill="var(--vnudocs-plum)" />
      <CatHead transform="translate(80 60) scale(1.08)" />
      <path
        d="M52 90Q80 106 108 90"
        fill="none"
        stroke="var(--vnudocs-coral-deep)"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path d="M74 99H88V120L81 113L74 120Z" fill="var(--vnudocs-butter)" />
    </svg>
  );
}

/** Mèo tha giấy. */
export function CatWalk(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 230 150" aria-hidden {...props}>
      <path
        d="M196 70C226 60 222 20 206 14"
        fill="none"
        stroke="var(--vnudocs-plum-fur)"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M74 142V96M104 142V100M166 142V100M194 142V92"
        stroke="var(--vnudocs-plum)"
        strokeWidth="17"
        strokeLinecap="round"
      />
      <path
        d="M60 88Q64 56 110 60H170Q206 62 204 100Q202 118 180 118H84Q58 118 60 88Z"
        fill="var(--vnudocs-plum)"
      />
      <CatHead transform="translate(56 60) rotate(-4) scale(0.9)" />
      <path
        d="M8 104L46 96L50 126L14 134Z"
        fill="var(--color-background-card)"
        stroke="var(--vnudocs-lilac)"
        strokeWidth="2"
      />
      <path
        d="M18 110L38 106M20 118L40 114"
        stroke="var(--vnudocs-violet)"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Mèo ngủ, để đặt vào hình khác. */
export function SleepingCat(props: SVGProps<SVGGElement>) {
  return (
    <g {...props}>
      <path
        d="M26 112C12 58 66 22 130 24C196 26 226 66 214 112Z"
        fill="var(--vnudocs-plum)"
      />
      <path
        d="M206 98C232 104 214 116 176 110S120 98 100 108"
        fill="none"
        stroke="var(--vnudocs-plum-fur)"
        strokeWidth="15"
        strokeLinecap="round"
      />
      <g transform="translate(62 76) rotate(-6) scale(0.95)">
        <path
          d="M-37 -4L-33 -42Q-32 -47 -27 -44L-6 -27ZM37 -4L33 -42Q32 -47 27 -44L6 -27Z"
          fill="var(--vnudocs-plum)"
        />
        <path
          d="M-30 -20L-28 -34L-16 -26ZM30 -20L28 -34L16 -26Z"
          fill="var(--vnudocs-coral-deep)"
        />
        <ellipse cx="0" cy="2" rx="40" ry="32" fill="var(--vnudocs-plum)" />
        <path
          d="M-24 3Q-15 11 -7 3M7 3Q15 11 24 3"
          fill="none"
          stroke="var(--vnudocs-lilac)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M-4.5 13H4.5L0 18Z" fill="var(--vnudocs-coral)" />
        <path
          d="M0 18Q-4 24 -9 21M0 18Q4 24 9 21"
          fill="none"
          stroke="var(--vnudocs-lilac)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}

/** Mèo ngủ. */
export function CatSleep(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 236 118" aria-hidden {...props}>
      <SleepingCat />
    </svg>
  );
}
