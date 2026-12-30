"use client";

import { useEffect } from "react";
import { attachEnter } from "./attach-enter";
import { attachPointerPlay, attachPoke } from "./attach-play";
import { attachTilt } from "./attach-tilt";

const effects = [attachTilt, attachPointerPlay, attachPoke, attachEnter];

/** Đặt một lần ở khung trang: thẻ nghiêng, mắt mèo, hàng sách, hình bấm được. */
export function PagePlay() {
  useEffect(() => {
    const stops = effects.map((attach) => attach(document.body));
    return () => stops.forEach((stop) => stop());
  }, []);
  return null;
}
