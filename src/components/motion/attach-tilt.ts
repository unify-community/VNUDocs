/** Góc nghiêng lớn nhất khi chuột ở sát mép thẻ. */
const MAX_TILT = 7;
const CARD = "[data-tilt-card]";

/**
 * Thẻ `data-tilt-card` đang nằm dưới chuột nghiêng theo chuột. Dùng chung một bộ
 * lắng nghe cho mọi thẻ bên trong `root`. CSS đọc --tilt-* và --glare-* khi
 * :hover, nên chuột rời đi là thẻ tự về chỗ cũ. Ngón tay thì ghi một lần lúc chạm:
 * thẻ lún về phía ngón tay khi :active.
 */
export function attachTilt(root: HTMLElement) {
  let frame = 0;
  let last: PointerEvent | undefined;

  const draw = () => {
    frame = 0;
    const card =
      last?.target instanceof Element && last.target.closest<HTMLElement>(CARD);
    if (!last || !card) return;
    const { left, top, width, height } = card.getBoundingClientRect();
    const x = (last.clientX - left) / width - 0.5;
    const y = (last.clientY - top) / height - 0.5;
    card.style.setProperty("--tilt-x", `${(-y * 2 * MAX_TILT).toFixed(1)}deg`);
    card.style.setProperty("--tilt-y", `${(x * 2 * MAX_TILT).toFixed(1)}deg`);
    card.style.setProperty("--glare-x", `${((x + 0.5) * 100).toFixed(0)}%`);
    card.style.setProperty("--glare-y", `${((y + 0.5) * 100).toFixed(0)}%`);
  };
  const handleMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    last = event;
    frame ||= requestAnimationFrame(draw);
  };

  const handleDown = (event: PointerEvent) => {
    if (event.pointerType !== "touch") return;
    last = event;
    draw();
  };

  root.addEventListener("pointermove", handleMove, { passive: true });
  root.addEventListener("pointerdown", handleDown, { passive: true });
  return () => {
    root.removeEventListener("pointerdown", handleDown);
    root.removeEventListener("pointermove", handleMove);
    cancelAnimationFrame(frame);
  };
}
