import type { SVGProps } from "react";

type IllustrationProps = SVGProps<SVGSVGElement>;

export function ExamScene(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 260 150" aria-hidden {...props}>
      <rect width="260" height="150" fill="var(--vnudocs-coral-mid)" />
      <rect y="106" width="260" height="44" fill="var(--vnudocs-wine)" />
      <circle cx="204" cy="46" r="27" fill="var(--color-background-card)" />
      <circle
        cx="204"
        cy="46"
        r="27"
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="5"
      />
      <path
        d="M204 30V46L215 53"
        stroke="var(--color-accent)"
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
      <g transform="rotate(-6 100 84)">
        <rect
          x="52"
          y="28"
          width="92"
          height="108"
          rx="4"
          fill="var(--color-background-card)"
        />
        <path
          d="M64 46H112M64 62H132M64 72H126M64 90H132M64 100H118"
          stroke="var(--color-accent)"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
      <g transform="rotate(32 170 112)">
        <rect
          x="140"
          y="106"
          width="66"
          height="12"
          fill="var(--vnudocs-butter)"
        />
        <path d="M206 106L222 112L206 118Z" fill="var(--color-accent)" />
        <rect
          x="130"
          y="106"
          width="12"
          height="12"
          fill="var(--vnudocs-iris)"
        />
      </g>
    </svg>
  );
}

export function NoteScene(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 260 150" aria-hidden {...props}>
      <rect width="260" height="150" fill="var(--vnudocs-butter-soft)" />
      <rect y="112" width="260" height="38" fill="var(--vnudocs-wood)" />
      <path
        d="M28 112V52L58 30"
        stroke="var(--color-accent)"
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M48 16L84 40L62 58L40 40Z" fill="var(--vnudocs-coral-deep)" />
      <path
        d="M62 56L84 42L128 112H48Z"
        fill="var(--vnudocs-butter-pale)"
        opacity="0.8"
      />
      <path
        d="M130 58C110 48 92 50 78 54V122C94 116 112 116 130 126C148 116 166 116 182 122V54C168 50 150 48 130 58Z"
        fill="var(--color-background-card)"
      />
      <path d="M130 58V126" stroke="var(--color-accent)" strokeWidth="3" />
      <path
        d="M90 68C100 66 110 67 120 71M90 82C100 80 110 81 120 85M140 71C150 67 160 66 170 68M140 85C150 81 158 80 164 81"
        stroke="var(--vnudocs-iris)"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
      <rect
        x="206"
        y="84"
        width="30"
        height="34"
        rx="4"
        fill="var(--vnudocs-wine)"
      />
      <path
        d="M221 84C221 64 208 58 202 56C202 70 210 78 221 84C221 60 232 50 242 48C242 66 232 78 221 84Z"
        fill="var(--vnudocs-leaf)"
      />
    </svg>
  );
}

export function SlideScene(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 260 150" aria-hidden {...props}>
      <rect width="260" height="150" fill="var(--vnudocs-sky-mid)" />
      <rect y="122" width="260" height="28" fill="var(--vnudocs-sky-floor)" />
      <rect
        x="50"
        y="16"
        width="160"
        height="86"
        rx="4"
        fill="var(--color-background-card)"
      />
      <rect
        x="44"
        y="10"
        width="172"
        height="9"
        rx="4"
        fill="var(--color-accent)"
      />
      <path
        d="M70 88V66H88V88M98 88V50H116V88M126 88V58H144V88M154 88V36H172V88"
        fill="var(--vnudocs-iris)"
      />
      <path d="M66 88H190" stroke="var(--color-accent)" strokeWidth="3" />
      <g fill="var(--color-accent)">
        <circle cx="54" cy="122" r="13" />
        <path d="M32 150C32 134 76 134 76 150Z" />
        <circle cx="206" cy="122" r="13" />
        <path d="M184 150C184 134 228 134 228 150Z" />
      </g>
      <g fill="var(--vnudocs-coral-deep)">
        <circle cx="130" cy="126" r="13" />
        <path d="M108 150C108 138 152 138 152 150Z" />
      </g>
    </svg>
  );
}

export function LabScene(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 260 150" aria-hidden {...props}>
      <rect width="260" height="150" fill="var(--vnudocs-plum-light)" />
      <rect y="118" width="260" height="32" fill="var(--color-accent)" />
      <circle cx="218" cy="34" r="15" fill="var(--vnudocs-butter)" />
      <g fill="var(--color-background-card)">
        <circle cx="30" cy="26" r="2" />
        <circle cx="58" cy="44" r="2" />
        <circle cx="186" cy="20" r="2" />
        <circle cx="238" cy="70" r="2" />
      </g>
      <rect
        x="66"
        y="28"
        width="128"
        height="80"
        rx="8"
        fill="var(--vnudocs-screen)"
      />
      <path d="M120 108H140V118H120Z" fill="var(--vnudocs-screen)" />
      <g strokeWidth="6" strokeLinecap="round">
        <path d="M80 46H104" stroke="var(--vnudocs-coral)" />
        <path d="M114 46H146" stroke="var(--vnudocs-sky)" />
        <path d="M92 60H130" stroke="var(--vnudocs-butter)" />
        <path d="M92 74H118" stroke="var(--vnudocs-sky)" />
        <path d="M128 74H168" stroke="var(--vnudocs-coral)" />
        <path d="M80 90H96" stroke="var(--vnudocs-coral)" />
      </g>
      <rect
        x="212"
        y="94"
        width="24"
        height="26"
        rx="4"
        fill="var(--vnudocs-coral-deep)"
      />
      <path
        d="M236 100C246 100 246 114 236 114"
        stroke="var(--vnudocs-coral-deep)"
        strokeWidth="5"
        fill="none"
      />
    </svg>
  );
}
