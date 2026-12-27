import { ShelfBooks, type ShelfBook } from "@/components/site/shelf-books";

/** Theo docs/design/login.html. */
const books: readonly ShelfBook[] = [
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
      <div data-wave="" data-poke="" className="login-books">
        <ShelfBooks books={books} />
      </div>
      <div className="login-board" />
    </div>
  );
}
