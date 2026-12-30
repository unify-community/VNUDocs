import { burstConfetti } from "./confetti";

/** Con ngươi lệch tối đa bao nhiêu, theo đơn vị của hình vẽ. */
const GAZE_X = 3.4;
const GAZE_Y = 1.6;
const WAVE_RADIUS = 210;
/** Cuốn ngay dưới chuột được kéo lên bao nhiêu rem, bằng phần chân sách khuất sau kệ. */
const WAVE_LIFT = 0.7;
const POKE_MS = 1500;
/** Nhấc tay một lúc thì mắt nhìn thẳng lại, sách về chỗ cũ. */
const REST_MS = 900;

const isOnScreen = ({ top, bottom, width }: DOMRect) =>
  width > 0 && bottom > 0 && top < window.innerHeight;

/** Mắt mèo `data-gaze` nhìn theo chuột. */
function lookAt(root: HTMLElement, x: number, y: number) {
  const looks = [...root.querySelectorAll<SVGGElement>("[data-gaze]")].map(
    (pupils) => {
      const box = pupils.getBoundingClientRect();
      if (!isOnScreen(box)) return null;
      const awayX = x - (box.left + box.width / 2);
      const awayY = y - (box.top + box.height / 2);
      const distance = Math.hypot(awayX, awayY) || 1;
      const strength = Math.min(1, distance / 90);
      // Hình đang bị lật ngang thì trái phải của mắt cũng lật theo.
      const side = (pupils.getScreenCTM()?.a ?? 1) < 0 ? -1 : 1;
      return {
        pupils,
        moveX: (awayX / distance) * strength * GAZE_X * side,
        moveY: (awayY / distance) * strength * GAZE_Y,
      };
    },
  );
  for (const look of looks) {
    if (look === null) continue;
    look.pupils.style.transform = `translate(${look.moveX.toFixed(2)}px, ${look.moveY.toFixed(2)}px)`;
  }
}

/** Sách trong `data-wave` được kéo khỏi kệ quanh chỗ chuột, như một làn sóng. */
function raiseWave(root: HTMLElement, x: number, y: number) {
  for (const row of root.querySelectorAll<HTMLElement>("[data-wave]")) {
    const box = row.getBoundingClientRect();
    if (!isOnScreen(box)) continue;
    const isNear = y > box.top - 60 && y < box.bottom;
    const books = [...row.children].filter(
      (book) => book instanceof HTMLElement,
    );
    const centers = books.map((book) => {
      const { left, width } = book.getBoundingClientRect();
      return left + width / 2;
    });
    books.forEach((book, index) => {
      const distance = Math.abs(x - (centers[index] ?? 0));
      const near = isNear ? Math.max(0, 1 - distance / WAVE_RADIUS) : 0;
      const eased = near * near * (3 - 2 * near);
      book.style.transform =
        eased === 0
          ? ""
          : `translateY(calc(${(-eased * WAVE_LIFT).toFixed(3)}rem * var(--book-scale, 1)))`;
    });
  }
}

/** Về lại như lúc chưa ai chạm vào. */
function settle(root: HTMLElement) {
  for (const toy of root.querySelectorAll<HTMLElement | SVGGElement>(
    "[data-gaze], [data-wave] > *",
  )) {
    toy.style.transform = "";
  }
}

/** Mắt mèo và hàng sách phản ứng theo chuột hay ngón tay đang lướt. */
export function attachPointerPlay(root: HTMLElement) {
  const media = window.matchMedia("(prefers-reduced-motion: no-preference)");
  let frame = 0;
  let rest = 0;
  let pointer = { x: 0, y: 0 };
  const draw = () => {
    frame = 0;
    lookAt(root, pointer.x, pointer.y);
    raiseWave(root, pointer.x, pointer.y);
  };
  const handleMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || !media.matches) return;
    pointer = { x: event.clientX, y: event.clientY };
    frame ||= requestAnimationFrame(draw);
  };
  // Đang cuộn thì trình duyệt cắt pointermove của ngón tay, touchmove vẫn có.
  const handleTouch = ({ touches }: TouchEvent) => {
    if (!media.matches) return;
    window.clearTimeout(rest);
    pointer = { x: touches[0].clientX, y: touches[0].clientY };
    frame ||= requestAnimationFrame(draw);
  };
  const handleLift = () => {
    window.clearTimeout(rest);
    rest = window.setTimeout(() => settle(root), REST_MS);
  };
  const touch = [
    ["touchstart", handleTouch],
    ["touchmove", handleTouch],
    ["touchend", handleLift],
    ["touchcancel", handleLift],
  ] as const;
  root.addEventListener("pointermove", handleMove, { passive: true });
  touch.forEach(([name, handle]) =>
    root.addEventListener(name, handle, { passive: true }),
  );
  return () => {
    root.removeEventListener("pointermove", handleMove);
    touch.forEach(([name, handle]) => root.removeEventListener(name, handle));
    window.clearTimeout(rest);
    cancelAnimationFrame(frame);
  };
}

/**
 * Bấm hay chạm vào hình trang trí `data-poke` thì gắn `data-poked` một lúc để
 * CSS chạy chuyển động; giá trị "confetti" thì tung thêm giấy vụn. Chỉ dành cho
 * hình `aria-hidden`: không mang thông tin nên không cần bàn phím.
 */
export function attachPoke(root: HTMLElement) {
  const timers = new Map<Element, number>();
  const handleClick = ({ target }: MouseEvent) => {
    const toy = target instanceof Element && target.closest("[data-poke]");
    if (!toy) return;
    window.clearTimeout(timers.get(toy));
    toy.removeAttribute("data-poked");
    // Đọc kích thước để trình duyệt nhận ra thuộc tính đã mất, rồi chạy lại từ đầu.
    toy.getBoundingClientRect();
    toy.setAttribute("data-poked", "");
    if (toy.getAttribute("data-poke") === "confetti") burstConfetti(toy);
    timers.set(
      toy,
      window.setTimeout(() => {
        toy.removeAttribute("data-poked");
        timers.delete(toy);
      }, POKE_MS),
    );
  };
  root.addEventListener("click", handleClick);
  return () => {
    root.removeEventListener("click", handleClick);
    timers.forEach((timer) => window.clearTimeout(timer));
  };
}
