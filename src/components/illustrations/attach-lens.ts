/** Tâm kính và độ phóng, theo đơn vị của hình vẽ. */
export const LENS = { x: 176, y: 92, zoom: 1.5 };
/** Khung hình đủ chứa cả hai tờ giấy nghiêng, góc dưới không bị cắt. */
export const LENS_VIEW = { width: 260, height: 204 };
const RANGE = { minX: -112, maxX: 26, minY: -34, maxY: 46 };
const SMOOTHING = 0.12;
const INTRO_MS = 750;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Phần nằm trong kính: giấy phóng to quanh tâm kính, sau khi kính dời đi. */
export const getLensTransform = (moveX: number, moveY: number) =>
  `translate(${(LENS.x * (1 - LENS.zoom) - LENS.zoom * moveX).toFixed(2)}px, ${(
    LENS.y * (1 - LENS.zoom) -
    LENS.zoom * moveY
  ).toFixed(2)}px) scale(${LENS.zoom})`;

/** Ref callback: kính lúp rà theo chuột, chữ dưới kính phóng to thật. */
export function attachLens(picture: SVGSVGElement | null) {
  if (picture === null) return;
  const lens = picture.querySelector<SVGGElement>(".lens");
  const content = picture.querySelector<SVGGElement>(".lens-content");
  const area = picture.closest<HTMLElement>(".page-banner") ?? picture;
  if (
    lens === null ||
    content === null ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }
  const position = { x: 0, y: 0 };
  // Vừa mở trang thì kính rà sang trái một lượt rồi về chỗ.
  let goal = { x: RANGE.minX, y: 8 };
  let frame = 0;

  const draw = () => {
    const restX = goal.x - position.x;
    const restY = goal.y - position.y;
    position.x += restX * SMOOTHING;
    position.y += restY * SMOOTHING;
    lens.style.transform = `translate(${position.x.toFixed(2)}px, ${position.y.toFixed(2)}px)`;
    content.style.transform = getLensTransform(position.x, position.y);
    frame =
      Math.abs(restX) + Math.abs(restY) > 0.2 ? requestAnimationFrame(draw) : 0;
  };
  const moveTo = (x: number, y: number) => {
    goal = { x, y };
    frame ||= requestAnimationFrame(draw);
  };
  const timer = window.setTimeout(() => moveTo(0, 0), INTRO_MS);
  frame = requestAnimationFrame(draw);

  const handleMove = (event: Event) => {
    if (!(event instanceof PointerEvent) || event.pointerType !== "mouse") {
      return;
    }
    window.clearTimeout(timer);
    const { left, top, width } = picture.getBoundingClientRect();
    if (width === 0) return;
    const unit = LENS_VIEW.width / width;
    moveTo(
      clamp((event.clientX - left) * unit - LENS.x, RANGE.minX, RANGE.maxX),
      clamp((event.clientY - top) * unit - LENS.y, RANGE.minY, RANGE.maxY),
    );
  };
  const handleLeave = () => moveTo(0, 0);
  area.addEventListener("pointermove", handleMove, { passive: true });
  area.addEventListener("pointerleave", handleLeave);
  return () => {
    area.removeEventListener("pointermove", handleMove);
    area.removeEventListener("pointerleave", handleLeave);
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
  };
}
