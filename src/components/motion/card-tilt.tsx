"use client";

import { useEffect } from "react";
import { attachTilt } from "./attach-tilt";

/** Đặt một lần ở khung trang: mọi thẻ `data-tilt-card` nghiêng theo chuột. */
export function CardTilt() {
  useEffect(() => attachTilt(document.body), []);
  return null;
}
