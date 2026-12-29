import { getBookPose, wrapOffset } from "@/lib/deck";

/** Lò xo kéo dãy sách về cuốn cần tới: nhanh, dừng êm, gần như không nảy. */
const STIFFNESS = 130;
const DAMPING = 21;
const MAX_STEP_S = 1 / 30;
/** Thả tay thì dãy trôi tiếp chừng này giây theo đà rồi mới chọn cuốn. */
const GLIDE_S = 0.22;
const MAX_GLIDE = 5;
/** Nhích ít hơn chừng này vẫn tính là bấm vào sách. */
const DRAG_SLOP = 6;
const WHEEL_REST_MS = 140;

export interface Deck {
  /** Sang cuốn kế bên. Bấm liền tay thì cộng dồn. */
  move: (step: 1 | -1) => void;
  detach: () => void;
}

/**
 * Điều khiển vòng sách. Không dùng thanh cuộn: vị trí là một con số, mỗi khung
 * hình tính lại tư thế của từng cuốn, nên đi mãi về một phía vẫn chỉ gặp lại
 * đúng bộ sách đó và không có lúc nào phải nhảy về giữa.
 */
export function attachDeck(row: HTMLElement): Deck {
  const books = [...row.children].filter((book) => book instanceof HTMLElement);
  const dots = [
    ...(row.parentElement?.querySelectorAll<HTMLElement>(".deck-dots > span") ??
      []),
  ];
  const count = books.length;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let position = 0;
  let speed = 0;
  let goal = 0;
  let last = 0;
  let frame = 0;
  let wheelTimer = 0;
  let isDragging = false;
  let drag: { id: number; x: number; from: number; time: number } | undefined;

  const draw = () => {
    books.forEach((book, index) => {
      const pose = getBookPose(wrapOffset(index - position, count), count);
      book.style.transform = pose.transform;
      book.style.opacity = String(pose.opacity);
      book.style.zIndex = String(pose.zIndex);
    });
  };
  const markDot = () => {
    if (dots.length === 0) return;
    const current =
      ((Math.round(goal) % dots.length) + dots.length) % dots.length;
    dots.forEach((dot, index) =>
      dot.toggleAttribute("data-current", index === current),
    );
  };
  const tick = (now: number) => {
    const step = Math.min((now - last) / 1000, MAX_STEP_S);
    last = now;
    speed += (-STIFFNESS * (position - goal) - DAMPING * speed) * step;
    position += speed * step;
    const isDone =
      Math.abs(position - goal) < 0.0008 && Math.abs(speed) < 0.004;
    if (isDone) {
      position = goal;
      speed = 0;
    }
    draw();
    frame = isDone ? 0 : requestAnimationFrame(tick);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const goTo = (next: number) => {
    goal = next;
    markDot();
    if (calm.matches) {
      stop();
      position = goal;
      draw();
      return;
    }
    if (frame !== 0) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  /** Một cuốn ứng với bao nhiêu pixel dưới ngón tay. */
  const getUnit = () => (books[0]?.offsetWidth ?? 200) * 0.8;

  const handleDown = (event: PointerEvent) => {
    isDragging = false;
    if (event.button !== 0) return;
    drag = {
      id: event.pointerId,
      x: event.clientX,
      from: position,
      time: event.timeStamp,
    };
  };
  const handleMove = (event: PointerEvent) => {
    if (drag?.id !== event.pointerId) return;
    // Nút chuột đã nhả ở ngoài dãy sách nên không có pointerup nào tới đây.
    if (event.buttons === 0) {
      handleUp(event);
      return;
    }
    const moved = event.clientX - drag.x;
    if (!isDragging) {
      if (Math.abs(moved) < DRAG_SLOP) return;
      isDragging = true;
      row.setPointerCapture(event.pointerId);
      row.setAttribute("data-dragging", "");
      stop();
      // Bắt đầu kéo từ chỗ đang đứng, không giật bù phần ngón tay đã nhích.
      drag = { ...drag, x: event.clientX, from: position };
      return;
    }
    const next = drag.from - moved / getUnit();
    const elapsed = Math.max((event.timeStamp - drag.time) / 1000, 0.001);
    speed += ((next - position) / elapsed - speed) * 0.4;
    drag.time = event.timeStamp;
    position = next;
    goal = next;
    markDot();
    draw();
  };
  const handleUp = (event: PointerEvent) => {
    if (drag?.id !== event.pointerId) return;
    const hasPaused = event.timeStamp - drag.time > 90;
    drag = undefined;
    if (!isDragging) return;
    row.removeAttribute("data-dragging");
    if (hasPaused) speed = 0;
    const glide = Math.max(-MAX_GLIDE, Math.min(MAX_GLIDE, speed * GLIDE_S));
    goTo(Math.round(position + glide));
  };
  /** Vừa kéo xong thì lần bấm sinh ra khi thả tay không mở sách. */
  const handleClick = (event: MouseEvent) => {
    if (!isDragging) return;
    isDragging = false;
    event.preventDefault();
    event.stopPropagation();
  };
  const handleWheel = (event: WheelEvent) => {
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault();
    goTo(goal + event.deltaX / getUnit());
    window.clearTimeout(wheelTimer);
    wheelTimer = window.setTimeout(() => goTo(Math.round(goal)), WHEEL_REST_MS);
  };
  /** Tab tới cuốn nào thì đưa cuốn đó ra giữa. */
  const handleFocus = ({ target }: FocusEvent) => {
    if (!(target instanceof Element) || !target.matches(":focus-visible")) {
      return;
    }
    const index = books.findIndex((book) => book.contains(target));
    if (index !== -1) {
      goTo(Math.round(goal) + wrapOffset(index - Math.round(goal), count));
    }
  };
  const move = (step: 1 | -1) => goTo(Math.round(goal) + step);
  const handleKey = (event: KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    // Alt + mũi tên là lệnh lùi, tiến trang của trình duyệt.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    event.preventDefault();
    move(event.key === "ArrowRight" ? 1 : -1);
  };
  const preventDrag = (event: Event) => event.preventDefault();

  draw();
  markDot();
  row.addEventListener("pointerdown", handleDown);
  row.addEventListener("pointermove", handleMove);
  row.addEventListener("pointerup", handleUp);
  row.addEventListener("pointercancel", handleUp);
  row.addEventListener("click", handleClick, { capture: true });
  row.addEventListener("wheel", handleWheel, { passive: false });
  row.addEventListener("focusin", handleFocus);
  row.addEventListener("keydown", handleKey);
  row.addEventListener("dragstart", preventDrag);
  return {
    move,
    detach: () => {
      stop();
      window.clearTimeout(wheelTimer);
      row.removeEventListener("pointerdown", handleDown);
      row.removeEventListener("pointermove", handleMove);
      row.removeEventListener("pointerup", handleUp);
      row.removeEventListener("pointercancel", handleUp);
      row.removeEventListener("click", handleClick, { capture: true });
      row.removeEventListener("wheel", handleWheel);
      row.removeEventListener("focusin", handleFocus);
      row.removeEventListener("keydown", handleKey);
      row.removeEventListener("dragstart", preventDrag);
    },
  };
}
