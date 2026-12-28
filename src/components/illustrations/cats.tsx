import { useId, type SVGProps } from "react";
import { gaze, poke } from "@/components/motion/play-props";

// Mèo tam thể: lông kem, một mảng tím và một mảng cam. Mắt nhỏ, đặt thấp và xa
// nhau. Chuyển động nằm trong motion/play.css, bám theo các lớp cat-* ở đây.
type IllustrationProps = SVGProps<SVGSVGElement>;

const OUTLINE = "var(--vnudocs-lilac-deep)";
const LINE = "var(--vnudocs-plum)";
const GINGER = "var(--vnudocs-coral)";

/** Lông trắng ở phía trên, ngả hồng kem xuống dưới. */
function FurGradient({ id }: { id: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.35" stopColor="var(--color-background-card)" />
      <stop offset="1" stopColor="var(--vnudocs-blush-light)" />
    </linearGradient>
  );
}

/** Một mảng thân: nền kem, các mảng màu cắt gọn trong hình, rồi viền mảnh. */
function Fur({
  id,
  shape,
  plum,
  ginger,
}: {
  id: string;
  shape: string;
  plum?: string;
  ginger?: string;
}) {
  return (
    <>
      <defs>
        <FurGradient id={`${id}fur`} />
        <clipPath id={`${id}clip`}>
          <path d={shape} />
        </clipPath>
      </defs>
      <path d={shape} fill={`url(#${id}fur)`} />
      <g clipPath={`url(#${id}clip)`}>
        {ginger && <path d={ginger} fill={GINGER} />}
        {plum && <path d={plum} fill="var(--vnudocs-plum-light)" />}
      </g>
      <path
        d={shape}
        fill="none"
        stroke={OUTLINE}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </>
  );
}

/** Đuôi và chân: một nét dày có viền mảnh cùng kiểu với thân. */
function Limb({
  d,
  width,
  fill = "var(--color-background-card)",
  className,
}: {
  d: string;
  width: number;
  fill?: string;
  className?: string;
}) {
  const line = { d, fill: "none", strokeLinecap: "round" } as const;
  return (
    <g className={className}>
      <path {...line} stroke={OUTLINE} strokeWidth={width + 3} />
      <path {...line} stroke={fill} strokeWidth={width} />
    </g>
  );
}

/** Mắt chớp (`cat-eyes`) và nhìn theo chuột (`data-gaze`). */
function CatEyes() {
  return (
    <g className="cat-eyes">
      <g {...gaze} className="cat-pupils">
        <g fill="var(--color-accent)">
          <ellipse cx="-18" cy="6" rx="5" ry="6" />
          <ellipse cx="18" cy="6" rx="5" ry="6" />
        </g>
        <g fill="var(--color-background-card)">
          <circle cx="-16.2" cy="3.6" r="1.9" />
          <circle cx="19.8" cy="3.6" r="1.9" />
          <circle cx="-19.8" cy="8.6" r="0.9" />
          <circle cx="16.2" cy="8.6" r="0.9" />
        </g>
      </g>
    </g>
  );
}

const HEAD =
  "M0 -27C-7 -27 -13 -26 -18.5 -24C-22 -29.5 -27 -34.5 -31.5 -36.8C-35 -38.6 -38 -37 -38.6 -33C-39.6 -26.5 -39.8 -19.5 -39.2 -13C-43.4 -7 -45.5 0 -45.5 6C-45.5 24 -26 33 0 33S45.5 24 45.5 6C45.5 0 43.4 -7 39.2 -13C39.8 -19.5 39.6 -26.5 38.6 -33C38 -37 35 -38.6 31.5 -36.8C27 -34.5 22 -29.5 18.5 -24C13 -26 7 -27 0 -27Z";

/** Đầu mèo, gốc tọa độ ở giữa mặt. `isAsleep` thì nhắm mắt, rê vào mới mở. */
function CatHead({
  id,
  isAsleep = false,
  ...props
}: SVGProps<SVGGElement> & { id: string; isAsleep?: boolean }) {
  const line = {
    fill: "none",
    stroke: LINE,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  } as const;
  return (
    <g {...props}>
      <Fur
        id={`${id}head`}
        shape={HEAD}
        plum="M-60 -50H-9C-7 -34 -9 -19 -19 -10C-29 -1.5 -42 -3 -60 -1Z"
        ginger="M60 -50H7C4 -37 9 -22 20 -13C31 -4 44 -7 60 -3Z"
      />
      <g fill="var(--vnudocs-blush-deep)">
        <path d="M-33.4 -31C-34.6 -25.5 -34.8 -21 -34.4 -16.5C-31.4 -19.3 -28 -21.4 -24.4 -22.8C-26.9 -26.2 -30 -29.2 -33.4 -31Z" />
        <path d="M33.4 -31C34.6 -25.5 34.8 -21 34.4 -16.5C31.4 -19.3 28 -21.4 24.4 -22.8C26.9 -26.2 30 -29.2 33.4 -31Z" />
      </g>
      <g fill="var(--vnudocs-coral)" opacity="0.5">
        <ellipse cx="-29" cy="15.5" rx="5.5" ry="3.2" />
        <ellipse cx="29" cy="15.5" rx="5.5" ry="3.2" />
      </g>
      {isAsleep ? (
        <g className="cat-awake">
          <CatEyes />
        </g>
      ) : (
        <CatEyes />
      )}
      {isAsleep && (
        <path
          {...line}
          className="cat-lids"
          d="M-24 5.5Q-18 11 -12 5.5M12 5.5Q18 11 24 5.5"
          strokeWidth="2.6"
        />
      )}
      <path
        d="M-2.4 10.6H2.4C3.9 10.6 4.3 12 3.3 13L1.1 15Q0 15.9 -1.1 15L-3.3 13C-4.3 12 -3.9 10.6 -2.4 10.6Z"
        fill="var(--vnudocs-coral-deep)"
      />
      <path
        {...line}
        d="M0 15.6Q-2 19.6 -5.6 18.2M0 15.6Q2 19.6 5.6 18.2"
        strokeWidth="1.7"
      />
      <path
        {...line}
        d="M-37 9L-49 7M-37 13.5L-48.5 15.5M37 9L49 7M37 13.5L48.5 15.5"
        stroke="var(--vnudocs-heather)"
        strokeWidth="1.1"
        opacity="0.6"
      />
    </g>
  );
}

/** Bàn chân nhìn từ trước, gốc tọa độ ở giữa. */
function Paw(props: SVGProps<SVGGElement>) {
  return (
    <g {...props}>
      <path
        d="M-12 8.5C-14 8.5 -14.5 5 -14 1C-13.2 -5.5 -8 -9 0 -9S13.2 -5.5 14 1C14.5 5 14 8.5 12 8.5Z"
        fill="var(--color-background-card)"
        stroke={OUTLINE}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M-4.4 3V7.4M4.4 3V7.4"
        fill="none"
        stroke={OUTLINE}
        strokeWidth="1.8"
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
        <CatHead id={id} transform="translate(65 44) scale(1.08)" />
      </g>
      <Paw transform="translate(25 57)" />
      <Paw transform="translate(105 57)" />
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
      <Limb
        className="cat-tail"
        d="M122 194C156 200 168 172 152 152"
        width={14}
        fill={GINGER}
      />
      <Fur
        id={`${id}body`}
        shape="M58 104C44 124 34 152 34 178C34 200 48 208 85 208S136 200 136 178C136 152 126 124 112 104Z"
        plum="M140 128C120 130 108 146 112 164C115 178 128 184 144 182Z"
        ginger="M26 170C42 166 54 174 56 188C58 200 50 208 40 214H20Z"
      />
      <path
        d="M85 182V200"
        fill="none"
        stroke={OUTLINE}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <Paw transform="translate(69 200)" />
      <Paw transform="translate(101 200)" />
      <path
        d="M55 116Q85 142 115 116"
        fill="none"
        stroke="var(--vnudocs-violet)"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M78 128H92V150Q92 153 89.4 151.2L85 148L80.6 151.2Q78 153 78 150Z"
        fill="var(--vnudocs-butter)"
        stroke="var(--vnudocs-butter-deep)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <g className="cat-head">
        <CatHead id={id} transform="translate(85 72) scale(1.5)" />
      </g>
    </svg>
  );
}

/** Mèo ngồi chờ. */
export function CatSit(props: IllustrationProps) {
  return <CatSitDrawing id={useId()} {...props} />;
}

function CatLeg({ x, isFar = false }: { x: number; isFar?: boolean }) {
  return (
    <Limb
      className="cat-leg"
      d={`M${x} 104V138`}
      width={17}
      fill={isFar ? "var(--vnudocs-mist-deep)" : undefined}
    />
  );
}

/** Mèo tha giấy. */
export function CatWalk(props: IllustrationProps) {
  const id = useId();
  return (
    <svg viewBox="0 0 230 150" aria-hidden {...props}>
      <Limb
        className="cat-tail"
        d="M198 84C224 78 228 50 212 34"
        width={13}
        fill="var(--vnudocs-plum-light)"
      />
      <CatLeg x={106} isFar />
      <CatLeg x={170} isFar />
      <CatLeg x={84} />
      <CatLeg x={193} />
      <Fur
        id={`${id}body`}
        shape="M58 88C60 72 82 64 108 65C132 66 152 60 174 62C198 64 211 80 210 100C209 118 197 124 178 122C150 119 126 124 102 124C74 124 56 112 58 88Z"
        plum="M176 50C160 72 172 96 192 98C206 99 214 92 222 86V50Z"
        ginger="M104 52C102 76 116 88 134 86C150 84 156 72 152 52Z"
      />
      <g className="cat-head">
        <CatHead id={id} transform="translate(56 56) rotate(-4) scale(1.08)" />
      </g>
      <g className="cat-paper">
        <path
          d="M31 81L61 74Q64 73.3 64.7 76.3L72 108Q72.7 111 69.7 111.7L39.7 118.7Q36.7 119.4 36 116.4L28.4 84.6Q27.7 81.7 31 81Z"
          fill="var(--color-background-card)"
          stroke={OUTLINE}
          strokeWidth="1.6"
        />
        <path
          d="M38 91L50 88.2M40 99L60 94.4M41.8 106.6L56 103.3"
          fill="none"
          stroke="var(--vnudocs-iris)"
          strokeWidth="2.6"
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
      <g
        fill="none"
        stroke="var(--vnudocs-heather)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="cat-zzz"
      >
        <path d="M35 19H45L35 31H45" />
        <path d="M35 19H45L35 31H45" />
        <path d="M35 19H45L35 31H45" />
      </g>
      <g className="cat-body">
        <Fur
          id={`${id}body`}
          shape="M52 113C34 113 28 98 36 80C50 50 88 34 130 34C184 34 219 62 220 94Q220 113 200 113Z"
          plum="M150 20C140 44 152 66 176 68C200 70 214 60 232 62V20Z"
          ginger="M90 24C82 48 94 64 112 64C130 64 138 48 132 24Z"
        />
        <path
          d="M160 104C152 86 164 74 184 78"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
      <Limb
        className="cat-tail cat-tail-curled"
        d="M211 96C222 110 192 108 170 106S134 100 118 106"
        width={12}
        fill={GINGER}
      />
      <CatHead id={id} isAsleep transform="translate(66 80) rotate(-5)" />
      <Paw transform="translate(104 106) scale(0.8)" />
    </g>
  );
}

/** Mèo ngủ. */
export function CatSleep(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 236 118" aria-hidden {...poke} {...props}>
      <SleepingCat />
    </svg>
  );
}
