"use client";

import type { ReactNode } from "react";
import { attachDrift } from "./pointer";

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
