import type { SVGProps } from "react";

// Các biểu tượng bộ mặc định của Astryx không có, vẽ cùng nét với bản vẽ.
const stroke = {
  viewBox: "0 0 20 20",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function MinusIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke} {...props}>
      <path d="M4 10h12" />
    </svg>
  );
}

export function PlusIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke} {...props}>
      <path d="M4 10h12M10 4v12" />
    </svg>
  );
}

export function BookmarkIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke} {...props}>
      <path d="M5 3h10v14l-5-4-5 4z" />
    </svg>
  );
}

export function BookmarkFilledIcon(props: SVGProps<SVGSVGElement>) {
  return <BookmarkIcon {...props} fill="currentColor" />;
}
