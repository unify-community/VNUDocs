import { useId, type SVGProps } from "react";

type IllustrationProps = SVGProps<SVGSVGElement>;

export function Plant(props: IllustrationProps) {
  const id = useId();
  return (
    <svg viewBox="0 0 150 220" aria-hidden {...props}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--vnudocs-coral)" />
          <stop offset="1" stopColor="var(--vnudocs-coral-deep)" />
        </linearGradient>
      </defs>
      <path
        d="M75 130C36 122 12 92 13 54C13 49 17 47 21 49C54 60 76 88 75 130Z"
        fill="var(--vnudocs-leaf)"
      />
      <path
        d="M75 130C74 78 96 42 132 25C137 23 141 26 141 31C142 80 118 118 75 130Z"
        fill="var(--vnudocs-leaf-light)"
      />
      <path
        d="M75 132C54 94 56 46 76 11C78 7 82 7 84 11C101 48 97 96 75 132Z"
        fill="var(--vnudocs-leaf-dark)"
      />
      <path
        d="M72 122C62 96 46 76 28 64M78 122C88 88 106 62 128 42M76 122C82 88 83 56 80 28"
        fill="none"
        stroke="var(--vnudocs-mint)"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.45"
      />
      <path
        d="M36 134H114L106 210Q105 220 95 220H55Q45 220 44 210Z"
        fill={`url(#${id})`}
      />
      <path
        d="M38 142H112L111 152H39Z"
        fill="var(--vnudocs-wine)"
        opacity="0.35"
      />
      <rect
        x="28"
        y="122"
        width="94"
        height="22"
        rx="8"
        fill="var(--vnudocs-coral-deep)"
      />
      <path
        d="M38 129H88"
        stroke="var(--color-background-card)"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.4"
      />
    </svg>
  );
}
