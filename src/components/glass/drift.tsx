"use client";

import type { ReactNode } from "react";
import { attachDrift } from "./pointer";

/** Lớp nền trang trí dời nhẹ theo chuột. */
export function Drift({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <div ref={attachDrift} className={`drift ${className}`}>
      {children}
    </div>
  );
}
