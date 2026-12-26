/** Phần mỗi khung hình tiến tới đích. Càng nhỏ càng trễ và càng mềm. */
const SMOOTHING = 0.09;
const LAPTOP_TILT = 6;
const LAPTOP_REST = 7;
const REPEL_RADIUS = 240;
const REPEL_DISTANCE = 44;

interface Layer {
  element: HTMLElement;
  depth: number;
  isRepelled: boolean;
  /** Tâm phần tử so với hero, đo khi chưa bị dời. */
  centerX: number;
  centerY: number;
  x: number;
  y: number;
}

/**
 * Ref callback cho hero: các lớp có data-depth trôi ngược chuột, khối có
 * data-repel né chuột, laptop nghiêng theo. Ghi thẳng `translate` và `transform`
 * lên từng phần tử để không phải tính lại kiểu của cả hero.
 */
export function attachStage(hero: HTMLElement | null) {
  if (hero === null) return;
  const media = window.matchMedia(
    "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
  );
  const laptop = hero.querySelector<HTMLElement>("[data-tilt]");
  const tilt = { x: 0, y: 0 };
  let layers: Layer[] = [];
  let pointer: { x: number; y: number } | undefined;
  let size = { width: 1, height: 1 };
  let frame = 0;

  const measure = () => {
    const box = hero.getBoundingClientRect();
    size = { width: box.width, height: box.height };
    layers = [...hero.querySelectorAll<HTMLElement>("[data-depth]")].map(
      (element) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        const known = layers.find((layer) => layer.element === element);
        const { x, y } = known ?? { x: 0, y: 0 };
        return {
          element,
          depth: Number(element.dataset.depth),
          isRepelled: element.dataset.repel !== undefined,
          centerX: left - box.left + width / 2 - x,
          centerY: top - box.top + height / 2 - y,
          x,
          y,
        };
      },
    );
  };

  const draw = () => {
    frame = 0;
    const aimX = pointer ? (pointer.x / size.width - 0.5) * 2 : 0;
    const aimY = pointer ? (pointer.y / size.height - 0.5) * 2 : 0;
    let distanceLeft = 0;

    for (const layer of layers) {
      let targetX = -aimX * layer.depth;
      let targetY = -aimY * layer.depth;
      if (pointer && layer.isRepelled) {
        const awayX = layer.centerX - pointer.x;
        const awayY = layer.centerY - pointer.y;
        const distance = Math.hypot(awayX, awayY) || 1;
        const push = Math.max(0, 1 - distance / REPEL_RADIUS) * REPEL_DISTANCE;
        targetX += (awayX / distance) * push;
        targetY += (awayY / distance) * push;
      }
      layer.x += (targetX - layer.x) * SMOOTHING;
      layer.y += (targetY - layer.y) * SMOOTHING;
      distanceLeft = Math.max(
        distanceLeft,
        Math.abs(targetX - layer.x),
        Math.abs(targetY - layer.y),
      );
      layer.element.style.translate = `${layer.x.toFixed(2)}px ${layer.y.toFixed(2)}px`;
    }

    tilt.x += (aimX - tilt.x) * SMOOTHING;
    tilt.y += (aimY - tilt.y) * SMOOTHING;
    if (laptop) {
      const rotateX = LAPTOP_REST - tilt.y * LAPTOP_TILT;
      const rotateY = tilt.x * LAPTOP_TILT;
      laptop.style.transform = `perspective(1800px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
    }
    distanceLeft = Math.max(
      distanceLeft,
      Math.abs(aimX - tilt.x) * 10,
      Math.abs(aimY - tilt.y) * 10,
    );
    if (distanceLeft > 0.1) requestDraw();
  };

  const requestDraw = () => {
    frame ||= requestAnimationFrame(draw);
  };

  const handleMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || !media.matches) return;
    const box = hero.getBoundingClientRect();
    if (pointer === undefined || box.width !== size.width) measure();
    pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
    requestDraw();
  };
  const handleLeave = () => {
    if (pointer === undefined) return;
    pointer = undefined;
    requestDraw();
  };

  hero.addEventListener("pointermove", handleMove, { passive: true });
  hero.addEventListener("pointerleave", handleLeave);
  return () => {
    hero.removeEventListener("pointermove", handleMove);
    hero.removeEventListener("pointerleave", handleLeave);
    cancelAnimationFrame(frame);
  };
}
