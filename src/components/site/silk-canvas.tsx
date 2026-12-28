"use client";

import { attachSilk } from "./attach-silk";

/** Dải lụa màu trôi chậm sau cả trang. Không vẽ được thì còn nền tĩnh phía dưới. */
export function SilkCanvas() {
  return <canvas ref={attachSilk} aria-hidden className="silk" />;
}
