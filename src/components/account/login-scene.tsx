import { Icon } from "@astryxdesign/core/Icon";
import { CatSit } from "@/components/illustrations/cats";
import { Plant } from "@/components/illustrations/plant";
import { poke } from "@/components/motion/play-props";
import { ShelfBooks, type ShelfBook } from "@/components/site/shelf-books";
import { SoftGradient } from "@/components/soft-gradient";

const leftBooks: readonly ShelfBook[] = [
  ["violet", 7],
  ["butter", 8.5],
  ["sky", 6.25],
  ["coral", 7.75],
];
const rightBooks: readonly ShelfBook[] = [
  ["lilac", 8],
  ["mulberry", 6.5],
  ["white", 7.25],
];

/** Những việc cần tài khoản. Xem và tải thì không cần. */
const benefits = [
  "Góp tài liệu và theo dõi lúc chờ duyệt",
  "Lưu tài liệu vào tủ của riêng bạn",
  "Bình chọn, yêu cầu tài liệu còn thiếu",
];

/** Góc thư viện buổi tối bên cạnh thẻ đăng nhập. */
export function LoginScene() {
  return (
    <div className="login-scene on-dark">
      <SoftGradient layout="dusk" />
      <div className="login-pitch">
        <p className="login-slogan">Khóa trước góp, khóa sau học.</p>
        <ul>
          {benefits.map((benefit) => (
            <li key={benefit}>
              <Icon icon="check" size="sm" color="inherit" />
              {benefit}
            </li>
          ))}
        </ul>
      </div>
      <div aria-hidden className="login-window">
        <span className="login-moon" />
      </div>
      <div aria-hidden className="login-shelf">
        <div data-wave="" {...poke} className="shelf-row">
          <ShelfBooks books={leftBooks} />
          <CatSit className="login-cat" />
          <ShelfBooks books={rightBooks} />
          <Plant className="login-plant" />
        </div>
        <div className="shelf-board" />
      </div>
    </div>
  );
}
