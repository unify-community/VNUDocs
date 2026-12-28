import type { CSSProperties } from "react";
import type { SpineTone } from "@/lib/book-spine";

/** Màu và chiều cao (rem) của từng cuốn. */
export type ShelfBook = readonly [tone: SpineTone, height: number];

/** Sách trang trí đứng sát nhau. Nơi dùng tự đặt khung và aria-hidden. */
export function ShelfBooks({ books }: { books: readonly ShelfBook[] }) {
  return books.map(([tone, height], index) => (
    <span
      key={index}
      // Hàng sách nhấp nhô theo chuột, xem motion/play-props.ts.
      suppressHydrationWarning
      className={`shelf-book book-tone-${tone}`}
      style={{ "--book-height": height, "--i": index } as CSSProperties}
    />
  ));
}
