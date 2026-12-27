import type { SVGProps } from "react";

type IllustrationProps = SVGProps<SVGSVGElement>;

export function IntegralGlyph(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 80 80" aria-hidden {...props}>
      <path
        d="M52 10C40 4 38 18 38 30V52C38 66 32 76 22 69"
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M54 40L70 58M70 40L54 58"
        stroke="var(--vnudocs-coral-deep)"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TreeGlyph(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 80 80" aria-hidden {...props}>
      <path
        d="M40 16L20 42M40 16L60 42M20 42L10 64M20 42L30 64M60 42L70 64"
        stroke="var(--color-background-card)"
        strokeWidth="4"
      />
      <circle cx="40" cy="16" r="9" fill="var(--vnudocs-butter)" />
      <circle cx="20" cy="42" r="8" fill="var(--vnudocs-sky)" />
      <circle cx="60" cy="42" r="8" fill="var(--vnudocs-sky)" />
      <circle cx="10" cy="65" r="7" fill="var(--vnudocs-coral)" />
      <circle cx="30" cy="65" r="7" fill="var(--vnudocs-coral)" />
      <circle cx="70" cy="65" r="7" fill="var(--vnudocs-coral)" />
    </svg>
  );
}

export function CodeGlyph(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 60 60" aria-hidden {...props}>
      <path
        d="M20 12L6 30L20 48M40 12L54 30L40 48"
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SigmaGlyph(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 60 60" aria-hidden {...props}>
      <path
        d="M45 16V10H15L33 30L15 50H45V44"
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
