import type { SVGProps } from "react";

// Hình gốc trong docs/design/art/. Đổi nét thì sửa ở đó trước. Riêng mắt lúc
// thức và chữ z của mèo ngủ chỉ có ở đây. Chuyển động nằm trong motion/play.css.
type IllustrationProps = SVGProps<SVGSVGElement>;

/** Mắt chớp (`cat-eyes`) và con ngươi nhìn theo chuột (`data-gaze`). */
function CatEyes() {
  return (
    <g className="cat-eyes">
      <ellipse cx="-15" cy="2" rx="8.5" ry="9.5" fill="var(--vnudocs-butter)" />
      <ellipse cx="15" cy="2" rx="8.5" ry="9.5" fill="var(--vnudocs-butter)" />
      <g data-gaze="" className="cat-pupils">
        <ellipse cx="-14" cy="3" rx="4" ry="7" fill="var(--color-accent)" />
        <ellipse cx="16" cy="3" rx="4" ry="7" fill="var(--color-accent)" />
        <circle cx="-12.5" cy="0" r="1.8" fill="var(--color-background-card)" />
        <circle cx="17.5" cy="0" r="1.8" fill="var(--color-background-card)" />
      </g>
    </g>
  );
}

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
      <CatEyes />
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
      <g className="cat-head">
        <CatHead transform="translate(65 48)" />
      </g>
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
        className="cat-tail"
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
      <g className="cat-head">
        <CatHead transform="translate(80 60) scale(1.08)" />
      </g>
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
        className="cat-tail"
        d="M196 70C226 60 222 20 206 14"
        fill="none"
        stroke="var(--vnudocs-plum-fur)"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <g stroke="var(--vnudocs-plum)" strokeWidth="17" strokeLinecap="round">
        <path className="cat-leg" d="M74 96V142" />
        <path className="cat-leg" d="M104 100V142" />
        <path className="cat-leg" d="M166 100V142" />
        <path className="cat-leg" d="M194 92V142" />
      </g>
      <path
        d="M60 88Q64 56 110 60H170Q206 62 204 100Q202 118 180 118H84Q58 118 60 88Z"
        fill="var(--vnudocs-plum)"
      />
      <g className="cat-head">
        <CatHead transform="translate(56 60) rotate(-4) scale(0.9)" />
      </g>
      <g className="cat-paper">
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
      </g>
    </svg>
  );
}

/** Mèo ngủ, để đặt vào hình khác. Rê chuột hay chạm vào hình thì mèo mở mắt. */
export function SleepingCat(props: SVGProps<SVGGElement>) {
  return (
    <g className="sleeping-cat" {...props}>
      <g
        fill="none"
        stroke="var(--vnudocs-plum)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="cat-zzz"
      >
        <path d="M34 18H46L34 32H46" />
        <path d="M34 18H46L34 32H46" />
        <path d="M34 18H46L34 32H46" />
      </g>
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
        <g className="cat-awake">
          <CatEyes />
        </g>
        <path
          className="cat-lids"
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
    <svg viewBox="0 0 236 118" aria-hidden data-poke="" {...props}>
      <SleepingCat />
    </svg>
  );
}
