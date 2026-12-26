"use client";

import type { ComponentPropsWithoutRef } from "react";
import { attachLens } from "./attach-lens";
import { attachLight } from "./pointer";

export interface GlassProps extends ComponentPropsWithoutRef<"div"> {
  /** "lens" cho lớp nổi, "frost" cho thẻ đặt trên gradient. */
  variant: "lens" | "frost";
  as?: "div" | "header" | "section";
  /** Lớp trắng dày hơn, cho bề mặt có nhiều chữ. */
  isDense?: boolean;
  /** Tắt để xem bản kính mờ mà Safari và Firefox nhận được. */
  hasRefraction?: boolean;
}

/** Kính lồng trong kính không lấy được nền phía ngoài, nên không đặt Glass trong Glass. */
export function Glass({
  variant,
  as: Tag = "div",
  isDense = false,
  hasRefraction = true,
  className = "",
  ...props
}: GlassProps) {
  const attach = variant === "frost" ? attachLight : attachLens;
  return (
    <Tag
      {...props}
      ref={variant === "lens" && !hasRefraction ? undefined : attach}
      className={`glass ${variant === "frost" ? "glass-frost" : ""} ${isDense ? "glass-dense" : ""} ${className}`}
    />
  );
}
