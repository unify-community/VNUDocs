import type { SVGProps } from "react";

type IllustrationProps = SVGProps<SVGSVGElement>;

/** Cây nhị phân tìm kiếm, vẽ trong khung 400 x 170. */
export function BinaryTree(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 400 170" aria-hidden {...props}>
      <path
        d="M200 26L110 82M200 26L290 82M110 82L62 140M110 82L158 140M290 82L338 140"
        stroke="var(--color-accent)"
        strokeWidth="3"
      />
      {/* Đường tìm số 14, chỉ chạy khi laptop mở trang này. */}
      <path
        className="tree-search"
        d="M200 26L290 82L338 140"
        pathLength="1"
        fill="none"
        stroke="var(--vnudocs-coral-deep)"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <g
        fontFamily="var(--font-family-heading)"
        fontWeight="700"
        fontSize="18"
        textAnchor="middle"
      >
        <circle cx="200" cy="26" r="22" fill="var(--vnudocs-violet)" />
        <text x="200" y="32" fill="var(--color-background-card)">
          8
        </text>
        <circle cx="110" cy="82" r="21" fill="var(--vnudocs-sky-soft)" />
        <text x="110" y="88" fill="var(--color-accent)">
          3
        </text>
        <circle cx="290" cy="82" r="21" fill="var(--vnudocs-sky-soft)" />
        <text x="290" y="88" fill="var(--color-accent)">
          10
        </text>
        <circle cx="62" cy="142" r="20" fill="var(--vnudocs-blush)" />
        <text x="62" y="148" fill="var(--color-accent)">
          1
        </text>
        <circle cx="158" cy="142" r="20" fill="var(--vnudocs-blush)" />
        <text x="158" y="148" fill="var(--color-accent)">
          6
        </text>
        <circle cx="338" cy="142" r="20" fill="var(--vnudocs-blush)" />
        <text x="338" y="148" fill="var(--color-accent)">
          14
        </text>
      </g>
    </svg>
  );
}
