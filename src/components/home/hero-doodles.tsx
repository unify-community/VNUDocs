import type { ReactNode } from "react";

/** Nét vẽ tay ngoài lề vở, mỗi hình một chủ đề môn học. Trôi ngược chuột. */
const doodles: {
  name: string;
  depth: number;
  viewBox: string;
  art: ReactNode;
}[] = [
  {
    name: "plane",
    depth: 20,
    viewBox: "0 0 170 90",
    art: (
      <>
        <path
          d="M4 78C30 84 52 74 56 56S42 32 36 44S58 66 88 52"
          strokeDasharray="1 8"
        />
        <path d="M100 48L162 10L138 66L124 50ZM124 50L162 10M124 50L122 68L132 58" />
      </>
    ),
  },
  {
    name: "wave",
    depth: 16,
    viewBox: "0 0 130 90",
    art: (
      <>
        <path d="M10 84V8M4 15L10 7L16 15M4 48H124M117 42L125 48L117 54" />
        <path
          d="M10 48C20 12 34 12 44 48S68 84 78 48S102 12 112 48"
          stroke="var(--vnudocs-coral-deep)"
        />
      </>
    ),
  },
  {
    name: "atom",
    depth: 26,
    viewBox: "0 0 100 100",
    art: (
      <>
        <ellipse cx="50" cy="50" rx="44" ry="16" />
        <ellipse cx="50" cy="50" rx="44" ry="16" transform="rotate(60 50 50)" />
        <ellipse
          cx="50"
          cy="50"
          rx="44"
          ry="16"
          transform="rotate(120 50 50)"
        />
        <circle
          cx="50"
          cy="50"
          r="5"
          fill="var(--vnudocs-coral)"
          stroke="none"
        />
        <circle
          cx="92"
          cy="45"
          r="4"
          fill="var(--vnudocs-violet)"
          stroke="none"
        />
      </>
    ),
  },
  {
    name: "molecule",
    depth: 18,
    viewBox: "0 0 120 110",
    art: (
      <>
        <path d="M44 22L74 39V73L44 90L14 73V39ZM44 32L65 44M65 68L44 80M23 68V44M74 39L100 24" />
        <circle
          cx="107"
          cy="20"
          r="7"
          fill="var(--vnudocs-butter)"
          stroke="var(--vnudocs-butter-deep)"
        />
      </>
    ),
  },
];

export function HeroDoodles() {
  return (
    <div aria-hidden className="hero-doodles">
      {doodles.map(({ name, depth, viewBox, art }) => (
        <span key={name} data-depth={depth} className={`doodle-${name}`}>
          <svg
            viewBox={viewBox}
            fill="none"
            stroke="var(--vnudocs-iris)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {art}
          </svg>
        </span>
      ))}
    </div>
  );
}
