"use client";

import { CatWalk } from "@/components/illustrations/cats";
import { attachWalker } from "./attach-walker";

/** Mèo tha giấy đi trên mép dải màu. */
export function WalkingCat() {
  return (
    <div ref={attachWalker} data-poke="" className="walking-cat">
      <CatWalk />
    </div>
  );
}
