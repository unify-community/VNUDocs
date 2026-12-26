"use client";

import type { ReactNode } from "react";
import { attachStage } from "./attach-stage";

export function HeroFrame({ children }: { children: ReactNode }) {
  return (
    <section ref={attachStage} className="hero">
      {children}
    </section>
  );
}
