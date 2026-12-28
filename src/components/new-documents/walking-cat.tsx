"use client";

import { CatWalk } from "@/components/illustrations/cats";
import { attachWalker } from "./attach-walker";
import { poke } from "@/components/motion/play-props";

/** Mèo tha giấy đi trên mép dải màu. */
export function WalkingCat() {
  return (
    <div ref={attachWalker} {...poke} className="walking-cat">
      <CatWalk />
    </div>
  );
}
