/** Tốc độ đi nhanh nhất, px mỗi giây. */
const SPEED = 170;
/** Tốc độ bắt kịp mong muốn, mỗi giây: càng nhỏ thì lấy đà và dừng càng êm. */
const PICK_UP = 8;
/** Còn cách đích d px thì chỉ đi nhanh d nhân số này, nên mèo dừng từ từ. */
const BRAKE = 2.2;
const ARRIVED = 0.6;
/** Đích phải xa hơn chừng này thì mèo mới cất bước. */
const MIN_STEP = 28;
const TEXT_GAP = 32;
const STROLL_MIN_MS = 3500;
const STROLL_MAX_MS = 8000;

/** Quãng mèo đi được về bên trái mà không giẫm lên chữ hay bộ lọc cùng hàng. */
function getRoom(cat: HTMLElement, x: number) {
  const art = cat.closest(".banner-art");
  const container = art?.parentElement;
  if (!container) return 0;
  const box = cat.getBoundingClientRect();
  const home = box.left - x;
  let edge = container.getBoundingClientRect().left;
  for (const sibling of container.children) {
    if (sibling === art) continue;
    const range = document.createRange();
    range.selectNodeContents(sibling);
    const content = range.getBoundingClientRect();
    if (content.bottom > box.top && content.top < box.bottom) {
      edge = Math.max(edge, content.right + TEXT_GAP);
    }
  }
  return Math.max(0, home - edge);
}

/**
 * Ref callback: mèo đi theo chuột trên mép dải màu. Không có chuột thì thỉnh
 * thoảng tự đi một đoạn. Vị trí nghỉ là góc phải.
 */
export function attachWalker(cat: HTMLElement | null) {
  if (cat === null) return;
  const banner = cat.closest<HTMLElement>(".page-banner");
  if (
    banner === null ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }
  let x = 0;
  let speed = 0;
  let goal = 0;
  let last = 0;
  let frame = 0;
  let timer = 0;
  let isVisible = false;

  const step = (now: number) => {
    const seconds = Math.min(now - last, 50) / 1000;
    last = now;
    const rest = goal - x;
    const wanted = Math.min(SPEED, Math.max(-SPEED, rest * BRAKE));
    speed += (wanted - speed) * Math.min(1, PICK_UP * seconds);
    x += speed * seconds;
    if (Math.abs(rest) < ARRIVED) {
      x = goal;
      speed = 0;
    }
    cat.style.translate = `${x.toFixed(1)}px 0`;
    if (x === goal) {
      frame = 0;
      delete cat.dataset.walking;
      plan();
    } else {
      frame = requestAnimationFrame(step);
    }
  };
  const walkTo = (next: number) => {
    if (Math.abs(next - x) < MIN_STEP) return;
    goal = next;
    cat.dataset.walking = "";
    cat.dataset.facing = goal > x ? "right" : "left";
    if (frame !== 0) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };
  const plan = () => {
    window.clearTimeout(timer);
    if (!isVisible) return;
    timer = window.setTimeout(
      () => {
        walkTo(-Math.random() * getRoom(cat, x));
        plan();
      },
      STROLL_MIN_MS + Math.random() * (STROLL_MAX_MS - STROLL_MIN_MS),
    );
  };
  const handleMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const { left, width } = cat.getBoundingClientRect();
    const aim = event.clientX - (left - x + width / 2);
    walkTo(Math.min(0, Math.max(-getRoom(cat, x), aim)));
    plan();
  };

  const observer = new IntersectionObserver(([entry]) => {
    isVisible = entry?.isIntersecting ?? false;
    plan();
  });
  observer.observe(cat);
  banner.addEventListener("pointermove", handleMove, { passive: true });
  return () => {
    observer.disconnect();
    banner.removeEventListener("pointermove", handleMove);
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
  };
}
