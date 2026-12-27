/** Lò xo kéo tờ giấy về vị trí thẳng, và lực cản làm nó dừng dần. */
const STIFFNESS = 0.02;
const DAMPING = 0.94;
const MAX_ANGLE = 9;
const REACH = 280;
const POINTER_FORCE = 0.045;
const SCROLL_FORCE = 0.012;
const MAX_GUST = 40;

const clamp = (value: number, limit: number) =>
  Math.min(limit, Math.max(-limit, value));

/**
 * Ref callback cho danh sách dây phơi: chuột lướt nhanh qua thì tạo gió, cuộn
 * trang thì cả dây rung. Tờ giấy lắc quanh kẹp rồi tự đứng yên.
 */
export function attachWind(list: HTMLElement | null) {
  if (list === null) return;
  const media = window.matchMedia("(prefers-reduced-motion: no-preference)");
  const swings = new Map<HTMLElement, { angle: number; speed: number }>();
  let frame = 0;
  let scrollTop = window.scrollY;

  const draw = () => {
    frame = 0;
    for (const [sheet, swing] of swings) {
      swing.speed = (swing.speed - swing.angle * STIFFNESS) * DAMPING;
      swing.angle = clamp(swing.angle + swing.speed, MAX_ANGLE);
      const isStill =
        Math.abs(swing.angle) < 0.03 && Math.abs(swing.speed) < 0.01;
      sheet.style.transform = isStill
        ? ""
        : `rotate(${swing.angle.toFixed(2)}deg)`;
      if (isStill || !sheet.isConnected) swings.delete(sheet);
    }
    if (swings.size > 0) frame = requestAnimationFrame(draw);
  };
  /** `getForce` nhận tâm và thứ tự của từng tờ đang thấy trên màn hình. */
  const blow = (getForce: (x: number, y: number, index: number) => number) => {
    if (!media.matches) return;
    list.querySelectorAll<HTMLElement>(".sheet").forEach((sheet, index) => {
      const { left, top, width, height } = sheet.getBoundingClientRect();
      if (top > window.innerHeight || top + height < 0) return;
      const force = getForce(left + width / 2, top + height / 2, index);
      if (Math.abs(force) < 0.02) return;
      const swing = swings.get(sheet) ?? { angle: 0, speed: 0 };
      swing.speed += force;
      swings.set(sheet, swing);
    });
    if (swings.size > 0) frame ||= requestAnimationFrame(draw);
  };

  const handleMove = ({
    pointerType,
    movementX,
    clientX,
    clientY,
  }: PointerEvent) => {
    if (pointerType !== "mouse" || movementX === 0) return;
    // Giấy treo phía trên nên phần dưới bị thổi theo chiều chuột là xoay ngược.
    const gust = -clamp(movementX, MAX_GUST) * POINTER_FORCE;
    blow((x, y) => {
      const distance = Math.hypot(x - clientX, y - clientY);
      return gust * Math.max(0, 1 - distance / REACH);
    });
  };
  const handleScroll = () => {
    const gust = clamp(window.scrollY - scrollTop, MAX_GUST) * SCROLL_FORCE;
    scrollTop = window.scrollY;
    blow((_x, _y, index) => (index % 2 === 0 ? gust : -gust * 0.8));
  };

  list.addEventListener("pointermove", handleMove, { passive: true });
  window.addEventListener("scroll", handleScroll, { passive: true });
  return () => {
    list.removeEventListener("pointermove", handleMove);
    window.removeEventListener("scroll", handleScroll);
    cancelAnimationFrame(frame);
  };
}
