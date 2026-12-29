"use client";

import { useId, type SVGProps } from "react";
import { attachLens, getLensTransform, LENS, LENS_VIEW } from "./attach-lens";

function Papers() {
  return (
    <>
      <g transform="rotate(-8 90 100)">
        <rect
          x="36"
          y="28"
          width="112"
          height="150"
          rx="8"
          fill="var(--color-background-card)"
        />
        <path
          d="M54 56H126M54 78H112M54 100H128M54 122H98"
          fill="none"
          stroke="var(--vnudocs-lilac)"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </g>
      <g transform="rotate(7 160 110)">
        <rect
          x="108"
          y="36"
          width="112"
          height="150"
          rx="8"
          fill="var(--vnudocs-butter-pale)"
        />
        <path
          d="M126 64H198M126 86H184M126 108H200"
          fill="none"
          stroke="var(--vnudocs-butter-deep)"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </g>
    </>
  );
}

/** Tìm kiếm: kính lúp rà theo chuột trên hai tờ giấy. */
export function SearchBanner(props: SVGProps<SVGSVGElement>) {
  const clipId = useId();
  return (
    <svg
      ref={attachLens}
      viewBox={`0 0 ${LENS_VIEW.width} ${LENS_VIEW.height}`}
      aria-hidden
      {...props}
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx={LENS.x} cy={LENS.y} r="42" />
        </clipPath>
      </defs>
      <Papers />
      <g className="lens">
        <circle cx={LENS.x} cy={LENS.y} r="42" fill="var(--vnudocs-sky-soft)" />
        <g clipPath={`url(#${clipId})`}>
          <g
            className="lens-content"
            style={{ transform: getLensTransform(0, 0) }}
          >
            <Papers />
          </g>
        </g>
        <circle
          cx={LENS.x}
          cy={LENS.y}
          r="44"
          fill="none"
          stroke="var(--vnudocs-plum)"
          strokeWidth="11"
        />
        <path
          d="M210 126L240 158"
          stroke="var(--vnudocs-plum)"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d="M156 82Q164 68 180 68"
          fill="none"
          stroke="var(--color-background-card)"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
