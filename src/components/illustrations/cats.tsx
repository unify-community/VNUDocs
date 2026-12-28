import { useId, type SVGProps } from "react";

// Chuyển động nằm trong motion/play.css, bám theo các lớp cat-* ở đây.
type IllustrationProps = SVGProps<SVGSVGElement>;

/** Lông sáng ở phía trên, đậm dần xuống dưới. */
function FurGradient({ id }: { id: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="var(--vnudocs-plum-fur)" />
      <stop offset="0.6" stopColor="var(--vnudocs-plum)" />
    </linearGradient>
  );
}

/** Mắt chớp (`cat-eyes`) và con ngươi nhìn theo chuột (`data-gaze`). */
function CatEyes({ id }: { id: string }) {
  return (
    <g className="cat-eyes">
      <defs>
        <radialGradient id={id} cx="0.5" cy="0.7" r="0.75">
          <stop offset="0" stopColor="var(--vnudocs-butter-pale)" />
          <stop offset="0.55" stopColor="var(--vnudocs-butter)" />
          <stop offset="1" stopColor="var(--vnudocs-butter-deep)" />
        </radialGradient>
      </defs>
      <ellipse cx="-16" cy="3" rx="10" ry="10.5" fill={`url(#${id})`} />
      <ellipse cx="16" cy="3" rx="10" ry="10.5" fill={`url(#${id})`} />
      <g data-gaze="" className="cat-pupils">
        <ellipse
          cx="-15.5"
          cy="3.5"
          rx="5"
          ry="7.5"
          fill="var(--color-accent)"
        />
        <ellipse
          cx="16.5"
          cy="3.5"
          rx="5"
          ry="7.5"
          fill="var(--color-accent)"
        />
        <g fill="var(--color-background-card)">
          <circle cx="-13.7" cy="0.2" r="2.3" />
          <circle cx="18.3" cy="0.2" r="2.3" />
          <circle cx="-17.4" cy="7" r="1.1" />
          <circle cx="14.6" cy="7" r="1.1" />
        </g>
      </g>
    </g>
  );
}

const HEAD_PATH =
  "M0 -25C-7 -25 -13 -24 -18 -22C-21 -29 -26 -36 -30 -40.5C-33 -44 -36 -43 -37 -38.5C-39 -29 -39.5 -20 -38.5 -11C-41.5 -4 -42.5 4 -40.5 11C-36.5 26 -20 34 0 34S36.5 26 40.5 11C42.5 4 41.5 -4 38.5 -11C39.5 -20 39 -29 37 -38.5C36 -43 33 -44 30 -40.5C26 -36 21 -29 18 -22C13 -24 7 -25 0 -25Z";

const mouth = {
  fill: "none",
  stroke: "var(--vnudocs-lilac)",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** Đầu mèo, gốc tọa độ ở giữa mặt. `isAsleep` thì nhắm mắt, rê vào mới mở. */
function CatHead({
  id,
  isAsleep = false,
  ...props
}: SVGProps<SVGGElement> & { id: string; isAsleep?: boolean }) {
  const eyes = <CatEyes id={`${id}eye`} />;
  return (
    <g {...props}>
      <defs>
        <FurGradient id={`${id}fur`} />
      </defs>
      <path d={HEAD_PATH} fill={`url(#${id}fur)`} />
      <path
        d="M-33 -34C-34.5 -27 -34.5 -21 -33.5 -16C-30.5 -19 -27 -20.5 -23 -21.5C-25.5 -26.5 -29 -31 -33 -34ZM33 -34C34.5 -27 34.5 -21 33.5 -16C30.5 -19 27 -20.5 23 -21.5C25.5 -26.5 29 -31 33 -34Z"
        fill="var(--vnudocs-coral-deep)"
      />
      <ellipse
        cx="0"
        cy="19"
        rx="14"
        ry="9"
        fill="var(--vnudocs-plum-fur)"
        opacity="0.7"
      />
      <g fill="var(--vnudocs-coral-deep)" opacity="0.38">
        <ellipse cx="-28" cy="17" rx="6" ry="3.6" />
        <ellipse cx="28" cy="17" rx="6" ry="3.6" />
      </g>
      {isAsleep ? <g className="cat-awake">{eyes}</g> : eyes}
      {isAsleep && (
        <path
          {...mouth}
          className="cat-lids"
          d="M-25 3Q-16 11.5 -7 3M7 3Q16 11.5 25 3"
          strokeWidth="3"
        />
      )}
      <path
        d="M-3.6 12.5H3.6C5.4 12.5 5.8 14.2 4.6 15.4L1.4 18.2Q0 19.2 -1.4 18.2L-4.6 15.4C-5.8 14.2 -5.4 12.5 -3.6 12.5Z"
        fill="var(--vnudocs-coral)"
      />
      <path
        {...mouth}
        d="M0 19Q-3.5 25 -8.5 22M0 19Q3.5 25 8.5 22"
        strokeWidth="2.2"
      />
      <path
        {...mouth}
        d="M-31 11Q-39 9 -47 10M-31 16Q-39 17 -46 20M31 11Q39 9 47 10M31 16Q39 17 46 20"
        strokeWidth="1.3"
        opacity="0.6"
      />
    </g>
  );
}

/** Bàn chân nhìn từ trước, gốc tọa độ ở giữa. */
function Paw(props: SVGProps<SVGGElement>) {
  return (
    <g {...props}>
      <rect
        x="-14"
        y="-9"
        width="28"
        height="18"
        rx="9"
        fill="var(--vnudocs-plum-fur)"
      />
      <path
        d="M-4.5 1.5V6.5M4.5 1.5V6.5"
        fill="none"
        stroke="var(--vnudocs-plum)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </g>
  );
}

/** Mèo ló đầu. */
export function CatPeek(props: IllustrationProps) {
  const id = useId();
  return (
    <svg viewBox="0 0 130 66" aria-hidden {...props}>
      <g className="cat-head">
        <CatHead id={id} transform="translate(65 47)" />
      </g>
      <Paw transform="translate(16 59)" />
      <Paw transform="translate(114 59)" />
    </svg>
  );
}

/** Mèo ngồi, không dùng hook để vẽ được vào ảnh chia sẻ (`toSvgUrl`). */
export function CatSitDrawing({
  id,
  ...props
}: IllustrationProps & { id: string }) {
  return (
    <svg viewBox="0 0 170 214" aria-hidden {...props}>
      <defs>
        <FurGradient id={id} />
      </defs>
      <path
        className="cat-tail"
        d="M112 196C154 202 166 166 149 146C141 136 144 124 154 124"
        fill="none"
        stroke="var(--vnudocs-plum-fur)"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M80 82C61 82 54 106 48 130C37 148 29 174 33 195Q35 208 49 208H111Q125 208 127 195C131 174 123 148 112 130C106 106 99 82 80 82Z"
        fill={`url(#${id})`}
      />
      <path
        d="M80 100C95 104 99 122 94 138C91 147 86 153 80 157C74 153 69 147 66 138C61 122 65 104 80 100Z"
        fill="var(--vnudocs-plum-fur)"
      />
      <path
        d="M80 162V198M50 200C41 184 46 168 58 162M110 200C119 184 114 168 102 162"
        fill="none"
        stroke="var(--vnudocs-plum-fur)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <Paw transform="translate(64 203)" />
      <Paw transform="translate(96 203)" />
      <path
        d="M54 97Q80 118 106 97"
        fill="none"
        stroke="var(--vnudocs-coral-deep)"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M73 109H87V129Q87 132 84.5 130.2L80 126.5L75.5 130.2Q73 132 73 129Z"
        fill="var(--vnudocs-butter)"
      />
      <g className="cat-head">
        <CatHead id={id} transform="translate(80 59) scale(1.24)" />
      </g>
    </svg>
  );
}

/** Mèo ngồi chờ. */
export function CatSit(props: IllustrationProps) {
  return <CatSitDrawing id={useId()} {...props} />;
}

function CatLeg({ x, isFar = false }: { x: number; isFar?: boolean }) {
  const fill = isFar ? "var(--vnudocs-plum-dark)" : "var(--vnudocs-plum)";
  return (
    <g className="cat-leg">
      <path
        d={`M${x} 98V138`}
        stroke={fill}
        strokeWidth="17"
        strokeLinecap="round"
      />
      <ellipse cx={x - 3} cy="141.5" rx="12" ry="7" fill={fill} />
    </g>
  );
}

/** Mèo tha giấy. */
export function CatWalk(props: IllustrationProps) {
  const id = useId();
  return (
    <svg viewBox="0 0 230 150" aria-hidden {...props}>
      <defs>
        <FurGradient id={id} />
      </defs>
      <path
        className="cat-tail"
        d="M196 80C224 74 226 44 211 33C202 26 204 15 213 15"
        fill="none"
        stroke="var(--vnudocs-plum-fur)"
        strokeWidth="13"
        strokeLinecap="round"
      />
      <CatLeg x={80} />
      <CatLeg x={106} isFar />
      <CatLeg x={166} isFar />
      <CatLeg x={192} />
      <path
        d="M58 90C58 70 78 62 102 64C124 67 144 60 166 61C192 62 206 78 204 99C202 114 192 119 178 117C158 111 130 121 104 121C76 122 58 112 58 90Z"
        fill={`url(#${id})`}
      />
      <g className="cat-head">
        <CatHead id={id} transform="translate(56 52) rotate(-4) scale(0.95)" />
      </g>
      <g className="cat-paper">
        <path
          d="M31 81L61 74Q64 73.3 64.7 76.3L72 108Q72.7 111 69.7 111.7L39.7 118.7Q36.7 119.4 36 116.4L28.4 84.6Q27.7 81.7 31 81Z"
          fill="var(--color-background-card)"
          stroke="var(--vnudocs-lilac)"
          strokeWidth="2"
        />
        <path
          d="M37 90L57 85.3M39 98.5L61 93.3M41 107L55 103.7"
          fill="none"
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
  const id = useId();
  return (
    <g className="sleeping-cat" {...props}>
      <defs>
        <FurGradient id={id} />
      </defs>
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
      <g className="cat-body">
        <path
          d="M40 113C22 112 20 92 34 74C54 42 88 24 128 24C184 24 222 58 220 94Q219 113 200 113Z"
          fill={`url(#${id})`}
        />
        <path
          d="M146 98C142 76 160 60 184 66"
          fill="none"
          stroke="var(--vnudocs-heather)"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.6"
        />
      </g>
      <path
        className="cat-tail cat-tail-curled"
        d="M210 92C226 110 196 113 170 110S128 101 108 107"
        fill="none"
        stroke="var(--vnudocs-plum-fur)"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <CatHead
        id={id}
        isAsleep
        transform="translate(62 77) rotate(-6) scale(0.98)"
      />
      <Paw transform="translate(96 107) scale(0.85)" />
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
