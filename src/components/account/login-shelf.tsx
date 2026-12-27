import type { CSSProperties } from "react";
import type { SpineTone } from "@/lib/book-spine";

/** Màu và chiều cao (rem) của từng cuốn, theo docs/design/login.html. */
const books: readonly [tone: SpineTone, height: number][] = [
  ["violet", 9.375],
  ["butter", 11.875],
  ["sky", 8],
  ["plum", 13.125],
  ["coral", 10.5],
  ["lilac", 14.75],
  ["mulberry", 9.125],
  ["white", 12.375],
  ["violet", 7.5],
  ["butter", 11.125],
  ["plum", 13.875],
  ["sky", 8.75],
  ["coral", 11.75],
  ["lilac", 10],
  ["violet", 12.875],
  ["butter", 8.25],
];

/** Hàng sách trang trí ở đáy trang đăng nhập. */
export function LoginShelf() {
  return (
    <div aria-hidden className="login-shelf">
      <div className="login-books">
        {books.map(([tone, height], index) => (
          <span
            key={index}
            className={`login-book book-tone-${tone}`}
            style={{ "--book-height": height } as CSSProperties}
          />
        ))}
      </div>
      <div className="login-board" />
    </div>
  );
}
