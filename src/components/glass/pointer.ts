/** Đọc vị trí trước, trả về hàm ghi, để các phần tử không làm nhau tính lại bố cục. */
type Follower = (x: number, y: number) => () => void;

const MAX_SHIFT = 25;
const followers = new Map<HTMLElement, Follower>();
let media: MediaQueryList | undefined;
let frame = 0;
let pointer = { x: 0, y: 0 };

function flush() {
  frame = 0;
  const writes = [...followers.values()].map((follow) =>
    follow(pointer.x, pointer.y),
  );
  writes.forEach((write) => write());
}

function handleMove(event: PointerEvent) {
  if (event.pointerType !== "mouse") return;
  pointer = { x: event.clientX, y: event.clientY };
  frame ||= requestAnimationFrame(flush);
}

function stop() {
  window.removeEventListener("pointermove", handleMove);
  cancelAnimationFrame(frame);
  frame = 0;
}

function sync() {
  stop();
  if (media?.matches && followers.size > 0) {
    window.addEventListener("pointermove", handleMove, { passive: true });
  }
}

function follow(element: HTMLElement, follower: Follower) {
  if (media === undefined) {
    media = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    media.addEventListener("change", sync);
  }
  followers.set(element, follower);
  sync();
  return () => {
    followers.delete(element);
    sync();
  };
}

const isOnScreen = ({ top, bottom }: DOMRect) =>
  bottom > 0 && top < window.innerHeight;
const skip = () => undefined;

/** Ref callback: dời nền theo chuột, tối đa 25px mỗi hướng. */
export function attachDrift(element: HTMLElement | null) {
  if (element === null) return;
  return follow(element, (x, y) => {
    if (!isOnScreen(element.getBoundingClientRect())) return skip;
    const shiftX = (x / window.innerWidth - 0.5) * 2 * MAX_SHIFT;
    const shiftY = (y / window.innerHeight - 0.5) * 2 * MAX_SHIFT;
    return () => {
      element.style.setProperty("--drift-x", `${shiftX.toFixed(1)}px`);
      element.style.setProperty("--drift-y", `${shiftY.toFixed(1)}px`);
    };
  });
}

/** Ref callback: cho biết vị trí chuột so với góc trên trái của thẻ kính. */
export function attachLight(element: HTMLElement | null) {
  if (element === null) return;
  return follow(element, (x, y) => {
    const box = element.getBoundingClientRect();
    if (!isOnScreen(box)) return skip;
    return () => {
      element.style.setProperty("--light-x", `${Math.round(x - box.left)}px`);
      element.style.setProperty("--light-y", `${Math.round(y - box.top)}px`);
    };
  });
}
