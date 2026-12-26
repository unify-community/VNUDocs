"use client";

import type { CSSProperties } from "react";
import { attachDrift } from "./pointer";

/** Lớp nền trang trí dời nhẹ theo chuột. */
export function Drift({
  className,
  style,
}: {
  className: string;
  style: CSSProperties;
}) {
  return (
    <div ref={attachDrift} className={`drift ${className}`} style={style} />
  );
}
