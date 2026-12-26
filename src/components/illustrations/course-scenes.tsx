import type { SVGProps } from "react";
import { BinaryTree } from "./binary-tree";

type IllustrationProps = SVGProps<SVGSVGElement>;

export function DatabaseScene(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 340 200" aria-hidden {...props}>
      <rect width="340" height="200" fill="var(--vnudocs-sky-soft)" />
      <rect
        x="60"
        y="34"
        width="220"
        height="132"
        rx="6"
        fill="var(--color-background-card)"
      />
      <path
        d="M60 40C60 36 62 34 66 34H274C278 34 280 36 280 40V66H60Z"
        fill="var(--vnudocs-violet)"
      />
      <path
        d="M60 100H280M60 133H280M134 66V166M206 66V166"
        stroke="var(--color-accent)"
        strokeWidth="3"
      />
      <rect
        x="135.500"
        y="101.500"
        width="69"
        height="30"
        fill="var(--vnudocs-butter)"
      />
      <circle
        cx="262"
        cy="150"
        r="30"
        fill="var(--color-background-card)"
        fillOpacity="0.6"
        stroke="var(--color-accent)"
        strokeWidth="7"
      />
      <path
        d="M284 172L306 192"
        stroke="var(--color-accent)"
        strokeWidth="11"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function NetworkScene(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 340 200" aria-hidden {...props}>
      <rect width="340" height="200" fill="var(--vnudocs-plum)" />
      <path
        d="M170 102L70 52M170 102L274 46M170 102L64 150M170 102L280 150"
        stroke="var(--vnudocs-sky)"
        strokeWidth="4"
        strokeDasharray="3 9"
        strokeLinecap="round"
      />
      <circle cx="170" cy="102" r="37" fill="var(--vnudocs-butter)" />
      <path
        d="M150 102H190M170 82V122M153 92C163 98 177 98 187 92M153 112C163 106 177 106 187 112"
        stroke="var(--color-accent)"
        strokeWidth="4"
        fill="none"
      />
      <g fill="var(--color-background-card)">
        <rect x="42" y="32" width="54" height="36" rx="5" />
        <rect x="248" y="28" width="54" height="36" rx="5" />
        <rect x="38" y="132" width="54" height="36" rx="5" />
        <rect x="254" y="132" width="54" height="36" rx="5" />
      </g>
      <g fill="var(--vnudocs-coral-deep)">
        <rect x="50" y="40" width="38" height="20" />
        <rect x="256" y="36" width="38" height="20" />
        <rect x="46" y="140" width="38" height="20" />
        <rect x="262" y="140" width="38" height="20" />
      </g>
    </svg>
  );
}

export function CalculusScene(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 340 200" aria-hidden {...props}>
      <rect width="340" height="200" fill="var(--vnudocs-butter-soft)" />
      <path
        d="M44 20V168H316"
        stroke="var(--color-accent)"
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M96 168V92C140 44 178 52 224 96V168Z"
        fill="var(--vnudocs-coral)"
      />
      <path
        d="M54 152C90 110 118 48 160 56C206 64 226 142 304 34"
        stroke="var(--vnudocs-violet)"
        strokeWidth="8"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="96" cy="94" r="8" fill="var(--color-accent)" />
      <circle cx="224" cy="98" r="8" fill="var(--color-accent)" />
    </svg>
  );
}

export function TreeScene(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 340 200" aria-hidden {...props}>
      <rect width="340" height="200" fill="var(--vnudocs-butter-soft)" />
      <rect
        x="24"
        y="20"
        width="292"
        height="160"
        rx="8"
        fill="var(--color-background-card)"
      />
      <BinaryTree x="36" y="36" width="268" height="128" />
    </svg>
  );
}
