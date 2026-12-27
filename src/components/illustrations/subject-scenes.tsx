import type { SVGProps } from "react";

// Hình gốc trong docs/design/art/. Đổi nét thì sửa ở đó trước.
type IllustrationProps = SVGProps<SVGSVGElement>;

export function AiScene(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 340 200" aria-hidden {...props}>
      <rect width="340" height="200" fill="var(--vnudocs-plum)" />
      <path
        d="M80 55L170 35M80 55L170 100M80 55L170 165M80 145L170 35M80 145L170 100M80 145L170 165M170 35L260 70M170 35L260 130M170 100L260 70M170 100L260 130M170 165L260 70M170 165L260 130"
        fill="none"
        stroke="var(--vnudocs-heather)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="80" cy="55" r="15" fill="var(--vnudocs-butter)" />
      <circle cx="80" cy="145" r="15" fill="var(--vnudocs-butter)" />
      <circle cx="170" cy="35" r="15" fill="var(--vnudocs-sky)" />
      <circle cx="170" cy="100" r="15" fill="var(--vnudocs-sky)" />
      <circle cx="170" cy="165" r="15" fill="var(--vnudocs-sky)" />
      <circle cx="260" cy="70" r="15" fill="var(--vnudocs-coral)" />
      <circle cx="260" cy="130" r="15" fill="var(--vnudocs-coral)" />
    </svg>
  );
}

export function StatisticsScene(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 340 200" aria-hidden {...props}>
      <rect width="340" height="200" fill="var(--vnudocs-butter-soft)" />
      <path
        d="M60 156C120 154 124 48 170 48S220 154 280 156Z"
        fill="var(--vnudocs-sky)"
      />
      <path
        d="M60 156C120 154 124 48 170 48S220 154 280 156"
        fill="none"
        stroke="var(--vnudocs-violet)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M46 158H294"
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M170 60V156"
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="7 8"
      />
      <g transform="rotate(12 270 66)">
        <rect
          x="244"
          y="40"
          width="52"
          height="52"
          rx="12"
          fill="var(--color-background-card)"
        />
        <circle cx="258" cy="54" r="5" fill="var(--vnudocs-coral-deep)" />
        <circle cx="270" cy="66" r="5" fill="var(--vnudocs-coral-deep)" />
        <circle cx="282" cy="78" r="5" fill="var(--vnudocs-coral-deep)" />
      </g>
    </svg>
  );
}

export function PhilosophyScene(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 340 200" aria-hidden {...props}>
      <rect width="340" height="200" fill="var(--vnudocs-lilac)" />
      <path d="M80 66L170 26L260 66Z" fill="var(--vnudocs-plum)" />
      <rect x="84" y="70" width="172" height="13" fill="var(--vnudocs-plum)" />
      <rect
        x="76"
        y="160"
        width="188"
        height="15"
        rx="3"
        fill="var(--vnudocs-plum)"
      />
      <rect
        x="98"
        y="90"
        width="22"
        height="64"
        rx="3"
        fill="var(--color-background-card)"
      />
      <rect
        x="138"
        y="90"
        width="22"
        height="64"
        rx="3"
        fill="var(--color-background-card)"
      />
      <rect
        x="180"
        y="90"
        width="22"
        height="64"
        rx="3"
        fill="var(--color-background-card)"
      />
      <rect
        x="220"
        y="90"
        width="22"
        height="64"
        rx="3"
        fill="var(--color-background-card)"
      />
    </svg>
  );
}

export function LanguageScene(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 340 200" aria-hidden {...props}>
      <rect width="340" height="200" fill="var(--vnudocs-butter)" />
      <path
        d="M66 40H186Q200 40 200 54V104Q200 118 186 118H112L88 142V118H66Q52 118 52 104V54Q52 40 66 40Z"
        fill="var(--color-background-card)"
      />
      <path
        d="M160 78H276Q290 78 290 92V138Q290 152 276 152H266V174L242 152H160Q146 152 146 138V92Q146 78 160 78Z"
        fill="var(--vnudocs-violet)"
      />
      <path
        d="M80 98L98 58L116 98M87 86H109"
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M172 105H262M172 126H232"
        fill="none"
        stroke="var(--color-background-card)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PhysicsScene(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 340 200" aria-hidden {...props}>
      <rect width="340" height="200" fill="var(--vnudocs-sky-soft)" />
      <path
        d="M70 34H270"
        fill="none"
        stroke="var(--vnudocs-plum)"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M170 38L112 128"
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M170 38L228 128"
        fill="none"
        stroke="var(--vnudocs-lilac)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="8 9"
      />
      <circle cx="108" cy="136" r="26" fill="var(--vnudocs-coral-deep)" />
      <path
        d="M124 164Q170 186 216 164"
        fill="none"
        stroke="var(--vnudocs-violet)"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="232" cy="136" r="26" fill="var(--color-background-card)" />
    </svg>
  );
}

export function OperatingSystemScene(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 340 200" aria-hidden {...props}>
      <rect width="340" height="200" fill="var(--vnudocs-sky)" />
      <rect
        x="62"
        y="34"
        width="150"
        height="104"
        rx="12"
        fill="var(--color-background-card)"
      />
      <path
        d="M62 46Q62 34 74 34H200Q212 34 212 46V58H62Z"
        fill="var(--vnudocs-coral-deep)"
      />
      <rect
        x="122"
        y="72"
        width="156"
        height="104"
        rx="12"
        fill="var(--vnudocs-plum)"
      />
      <path
        d="M122 84Q122 72 134 72H266Q278 72 278 84V96H122Z"
        fill="var(--vnudocs-violet)"
      />
      <circle cx="138" cy="84" r="5" fill="var(--vnudocs-butter)" />
      <circle cx="154" cy="84" r="5" fill="var(--vnudocs-coral)" />
      <path
        d="M142 118L156 130L142 142M168 144H200"
        fill="none"
        stroke="var(--vnudocs-lilac)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MechanicsScene(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 340 200" aria-hidden {...props}>
      <rect width="340" height="200" fill="var(--vnudocs-blush)" />
      <rect
        x="126.5"
        y="48"
        width="19"
        height="128"
        rx="4"
        fill="var(--vnudocs-violet)"
        transform="rotate(0 136 112)"
      />
      <rect
        x="126.5"
        y="48"
        width="19"
        height="128"
        rx="4"
        fill="var(--vnudocs-violet)"
        transform="rotate(30 136 112)"
      />
      <rect
        x="126.5"
        y="48"
        width="19"
        height="128"
        rx="4"
        fill="var(--vnudocs-violet)"
        transform="rotate(60 136 112)"
      />
      <rect
        x="126.5"
        y="48"
        width="19"
        height="128"
        rx="4"
        fill="var(--vnudocs-violet)"
        transform="rotate(90 136 112)"
      />
      <rect
        x="126.5"
        y="48"
        width="19"
        height="128"
        rx="4"
        fill="var(--vnudocs-violet)"
        transform="rotate(120 136 112)"
      />
      <rect
        x="126.5"
        y="48"
        width="19"
        height="128"
        rx="4"
        fill="var(--vnudocs-violet)"
        transform="rotate(150 136 112)"
      />
      <circle cx="136" cy="112" r="50" fill="var(--vnudocs-violet)" />
      <circle cx="136" cy="112" r="21" fill="var(--vnudocs-blush)" />
      <rect
        x="221.7"
        y="27.8"
        width="12.5"
        height="84.5"
        rx="4"
        fill="var(--vnudocs-plum)"
        transform="rotate(0 228 70)"
      />
      <rect
        x="221.7"
        y="27.8"
        width="12.5"
        height="84.5"
        rx="4"
        fill="var(--vnudocs-plum)"
        transform="rotate(30 228 70)"
      />
      <rect
        x="221.7"
        y="27.8"
        width="12.5"
        height="84.5"
        rx="4"
        fill="var(--vnudocs-plum)"
        transform="rotate(60 228 70)"
      />
      <rect
        x="221.7"
        y="27.8"
        width="12.5"
        height="84.5"
        rx="4"
        fill="var(--vnudocs-plum)"
        transform="rotate(90 228 70)"
      />
      <rect
        x="221.7"
        y="27.8"
        width="12.5"
        height="84.5"
        rx="4"
        fill="var(--vnudocs-plum)"
        transform="rotate(120 228 70)"
      />
      <rect
        x="221.7"
        y="27.8"
        width="12.5"
        height="84.5"
        rx="4"
        fill="var(--vnudocs-plum)"
        transform="rotate(150 228 70)"
      />
      <circle cx="228" cy="70" r="33" fill="var(--vnudocs-plum)" />
      <circle cx="228" cy="70" r="13.86" fill="var(--vnudocs-blush)" />
    </svg>
  );
}

export function ElectronicsScene(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 340 200" aria-hidden {...props}>
      <rect width="340" height="200" fill="var(--vnudocs-mint)" />
      <path
        d="M120 40V24M120 160V176M96 64H76M244 64H264M145 40V24M145 160V176M96 88H76M244 88H264M170 40V24M170 160V176M96 112H76M244 112H264M195 40V24M195 160V176M96 136H76M244 136H264"
        fill="none"
        stroke="var(--vnudocs-plum)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="100"
        y="40"
        width="140"
        height="120"
        rx="18"
        fill="var(--vnudocs-plum)"
      />
      <rect
        x="136"
        y="72"
        width="68"
        height="56"
        rx="10"
        fill="var(--vnudocs-butter)"
      />
      <path
        d="M152 100H162L170 86L178 114L184 100H190"
        fill="none"
        stroke="var(--vnudocs-plum)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
