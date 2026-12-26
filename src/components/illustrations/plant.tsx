import type { SVGProps } from "react";

type IllustrationProps = SVGProps<SVGSVGElement>;

export function Plant(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 150 220" aria-hidden {...props}>
      <path
        d="M75 128C75 70 40 52 14 48C16 92 40 116 75 128Z"
        fill="var(--vnudocs-leaf)"
      />
      <path
        d="M75 128C75 58 108 30 138 24C140 78 112 116 75 128Z"
        fill="var(--vnudocs-leaf-light)"
      />
      <path
        d="M75 130C62 84 66 40 80 8C100 44 98 92 75 130Z"
        fill="var(--vnudocs-leaf-dark)"
      />
      <path d="M34 128H116L106 220H44Z" fill="var(--vnudocs-coral-deep)" />
      <path d="M30 122H120V142H30Z" fill="var(--vnudocs-wine)" />
    </svg>
  );
}
