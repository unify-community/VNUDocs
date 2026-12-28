"use client";

import { useEffect } from "react";
import { attachBloom } from "./attach-bloom";
import { attachPointerPlay, attachPoke } from "./attach-play";
import { attachTilt } from "./attach-tilt";

const effects = [attachTilt, attachPointerPlay, attachPoke, attachBloom];

/** Đặt một lần ở khung trang: thẻ nghiêng, mắt mèo, hàng sách, hình bấm được, màu loang trên nút. */
export function PagePlay() {
  useEffect(() => {
    const stops = effects.map((attach) => attach(document.body));
    return () => stops.forEach((stop) => stop());
  }, []);
  return null;
}
