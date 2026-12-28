import { useId, type SVGProps } from "react";
import { SleepingCat } from "./cats";

type IllustrationProps = SVGProps<SVGSVGElement>;

interface StackBookProps {
  x: number;
  y: number;
  width: number;
  fill: string;
  edge: string;
}

/** Sách nằm quay gáy ra ngoài: gáy cong, hai cặp vạch và nhãn tên. */
function SpineBook({ x, y, width, fill, edge }: StackBookProps) {
  const right = x + width;
  return (
    <g className="stack-book">
      <rect x={x} y={y} width={width} height="34" rx="9" fill={fill} />
      <path
        d={`M${x + 1} ${y + 22}H${right - 1}V${y + 25}Q${right - 1} ${y + 34} ${right - 9} ${y + 34}H${x + 9}Q${x + 1} ${y + 34} ${x + 1} ${y + 25}Z`}
        fill={edge}
        opacity="0.45"
      />
      <path
        d={`M${x + 10} ${y + 6}H${right - 10}`}
        stroke="var(--color-background-card)"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.35"
      />
      <path
        d={`M${x + 24} ${y}V${y + 34}M${x + 31} ${y}V${y + 34}M${right - 24} ${y}V${y + 34}M${right - 31} ${y}V${y + 34}`}
        stroke={edge}
        strokeWidth="3"
      />
      <rect
        x={x + width / 2 - 34}
        y={y + 12}
        width="68"
        height="10"
        rx="5"
        fill="var(--color-background-card)"
        opacity="0.75"
      />
    </g>
  );
}

/** Sách nằm quay ruột ra ngoài: bìa ôm lấy xếp giấy, có dây đánh dấu. */
function PagesBook({ x, y, width, fill, edge }: StackBookProps) {
  const right = x + width - 3;
  return (
    <g className="stack-book">
      <path
        d={`M${x + 12} ${y + 4}H${right - 6}Q${right - 12} ${y + 17} ${right - 6} ${y + 30}H${x + 12}Z`}
        fill="var(--vnudocs-haze)"
      />
      <path
        d={`M${x + 22} ${y + 12}H${right - 9}M${x + 22} ${y + 17}H${right - 10}M${x + 22} ${y + 22}H${right - 9}`}
        stroke="var(--vnudocs-lilac)"
        strokeWidth="1.5"
      />
      <path
        d={`M${right} ${y}a3 3 0 0 1 0 6H${x + 21}C${x + 12} ${y + 6} ${x + 12} ${y + 28} ${x + 21} ${y + 28}H${right}a3 3 0 0 1 0 6H${x + 17}C${x - 4} ${y + 34} ${x - 4} ${y} ${x + 17} ${y}Z`}
        fill={fill}
      />
      <path
        d={`M${x + 21} ${y + 28}H${right}a3 3 0 0 1 0 6H${x + 17}C${x + 8} ${y + 34} ${x + 3} ${y + 28} ${x + 2} ${y + 21}C${x + 6} ${y + 27} ${x + 13} ${y + 30} ${x + 21} ${y + 28}Z`}
        fill={edge}
        opacity="0.6"
      />
      <path
        d={`M${right - 46} ${y + 14}V${y + 43}L${right - 41} ${y + 39}L${right - 36} ${y + 43}V${y + 14}Z`}
        fill="var(--vnudocs-coral-deep)"
      />
    </g>
  );
}

/** Môn học. */
export function CoursesBanner(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 330 210" aria-hidden data-poke="" {...props}>
      <SpineBook
        x={20}
        y={176}
        width={290}
        fill="var(--vnudocs-violet)"
        edge="var(--vnudocs-violet-deep)"
      />
      <PagesBook
        x={38}
        y={142}
        width={250}
        fill="var(--vnudocs-butter)"
        edge="var(--vnudocs-butter-deep)"
      />
      <SpineBook
        x={26}
        y={108}
        width={262}
        fill="var(--vnudocs-coral)"
        edge="var(--vnudocs-coral-deep)"
      />
      <SleepingCat transform="translate(46 -2) scale(.95)" />
    </svg>
  );
}

/** Bảng xếp hạng. */
export function LeaderboardBanner(props: IllustrationProps) {
  const id = useId();
  return (
    <svg viewBox="0 0 260 190" aria-hidden data-poke="confetti" {...props}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0" stopColor="var(--vnudocs-butter-pale)" />
          <stop offset="0.45" stopColor="var(--vnudocs-butter)" />
          <stop offset="1" stopColor="var(--vnudocs-butter-deep)" />
        </linearGradient>
      </defs>
      <g className="trophy">
        <path
          d="M88 48H70C56 48 54 60 60 74C66 88 80 95 98 95M172 48H190C204 48 206 60 200 74C194 88 180 95 162 95"
          fill="none"
          stroke="var(--vnudocs-butter-deep)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M122 118H138C138 132 141 140 150 148H110C119 140 122 132 122 118Z"
          fill="var(--vnudocs-butter-deep)"
        />
        <path
          d="M84 38V76C84 106 104 125 130 125S176 106 176 76V38Z"
          fill={`url(#${id})`}
        />
        <rect
          x="78"
          y="29"
          width="104"
          height="13"
          rx="6.5"
          fill="var(--vnudocs-butter)"
        />
        <path
          d="M95 52V76Q95 91 103 101"
          fill="none"
          stroke="var(--color-background-card)"
          strokeWidth="6"
          strokeLinecap="round"
          opacity="0.75"
        />
        <path
          className="trophy-star"
          d="M130 52L137 68L154 69L141 80L145 97L130 88L115 97L119 80L106 69L123 68Z"
          fill="var(--color-background-card)"
          stroke="var(--color-background-card)"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </g>
      <rect
        x="92"
        y="146"
        width="76"
        height="20"
        rx="8"
        fill="var(--vnudocs-plum)"
      />
      <rect
        x="74"
        y="160"
        width="112"
        height="30"
        rx="9"
        fill="var(--vnudocs-violet)"
      />
      <path
        d="M85 167H175"
        stroke="var(--color-background-card)"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.3"
      />
      <path
        className="sparkle"
        d="M40 46Q42.5 63.5 60 66Q42.5 68.5 40 86Q37.5 68.5 20 66Q37.5 63.5 40 46Z"
        fill="var(--vnudocs-coral)"
      />
      <path
        className="sparkle"
        d="M223 107Q225 121 239 123Q225 125 223 139Q221 125 207 123Q221 121 223 107Z"
        fill="var(--vnudocs-coral)"
      />
    </svg>
  );
}
