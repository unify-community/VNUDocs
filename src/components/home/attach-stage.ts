import { addTick } from "@/components/motion/ticker";

/** Phần quãng đường còn lại sau một giây. Càng lớn càng trễ và càng mềm. */
const LAG = 0.004;
const LAPTOP_TILT = 6;
const LAPTOP_REST = 7;
/** Quãng vệt sáng trên màn hình laptop chạy theo chuột, tính theo phần trăm. */
const GLARE_SHIFT = 22;
const REPEL_RADIUS = 240;
const REPEL_DISTANCE = 44;
/** Khoảng trống giữa khối 3D và tiêu đề, gồm cả phần cạnh dày của khối. */
const TITLE_GAP = 16;
/** Khối 3D treo trên lò xo: thả ra thì bật về chỗ cũ và lắc vài nhịp. */
const STIFFNESS = 90;
const DAMPING = 7.5;
const MAX_STEP_S = 1 / 30;
const MAX_SWING_DEG = 24;
const BOB_PX = 7;

interface Point {
  x: number;
  y: number;
}

interface Layer {
  element: HTMLElement;
  depth: number;
  /** Khối 3D: né chuột, bồng bềnh và cầm kéo được. */
  isTile: boolean;
  /** Tâm phần tử so với hero, đo khi chưa bị dời. */
  centerX: number;
  centerY: number;
  limits: Limits;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
}

/** Quãng dời cho phép, để khối 3D không tự che chữ của tiêu đề. */
interface Limits {
  minX: number;
  maxX: number;
  minY: number;
}

const NO_LIMITS: Limits = { minX: -Infinity, maxX: Infinity, minY: -Infinity };

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Khối nằm ngang hàng tiêu đề thì chặn theo chiều ngang, nằm dưới thì chặn phía trên. */
function getLimits(tile: DOMRect, title: DOMRect): Limits {
  if (tile.top >= title.bottom) {
    return {
      ...NO_LIMITS,
      minY: Math.min(0, title.bottom + TITLE_GAP - tile.top),
    };
  }
  const isLeft = tile.left + tile.width / 2 < title.left + title.width / 2;
  return isLeft
    ? { ...NO_LIMITS, maxX: Math.max(0, title.left - TITLE_GAP - tile.right) }
    : { ...NO_LIMITS, minX: Math.min(0, title.right + TITLE_GAP - tile.left) };
}

function getTextBox(element: HTMLElement): DOMRect {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect();
}

/**
 * Ref callback cho hero: các lớp có data-depth trôi ngược chuột, laptop nghiêng
 * theo, khối có data-tile né chuột và cầm kéo được. Ghi thẳng `translate` và
 * `rotate` lên từng phần tử để không phải tính lại kiểu của cả hero.
 *
 * Có tương tác thì vẽ theo tần số màn hình; đứng yên thì khối chỉ bồng bềnh theo
 * nhịp chung 30 khung hình.
 */
export function attachStage(hero: HTMLElement | null) {
  if (hero === null) return;
  const media = window.matchMedia(
    "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
  );
  if (!media.matches) return;
  const laptop = hero.querySelector<HTMLElement>("[data-tilt]");
  const glare = hero.querySelector<HTMLElement>("[data-glare]");
  const title = hero.querySelector<HTMLElement>(".hero-title");
  const tilt = { x: 0, y: 0 };
  let layers: Layer[] = [];
  let pointer: Point | undefined;
  let held: { layer: Layer; grip: Point } | undefined;
  let size = { width: 1, height: 1 };
  let bobTime = 0;
  let last = 0;
  let frame = 0;
  let stopBob: (() => void) | undefined;

  const measure = () => {
    const box = hero.getBoundingClientRect();
    size = { width: box.width, height: box.height };
    const titleBox = title && getTextBox(title);
    layers = [...hero.querySelectorAll<HTMLElement>("[data-depth]")].map(
      (element) => {
        const known = layers.find((layer) => layer.element === element);
        const { x, y, speedX, speedY } = known ?? {
          x: 0,
          y: 0,
          speedX: 0,
          speedY: 0,
        };
        const moved = element.getBoundingClientRect();
        const { width, height } = moved;
        const rest = new DOMRect(moved.left - x, moved.top - y, width, height);
        const isTile = element.dataset.tile !== undefined;
        return {
          element,
          depth: Number(element.dataset.depth),
          isTile,
          centerX: rest.left - box.left + width / 2,
          centerY: rest.top - box.top + height / 2,
          limits: isTile && titleBox ? getLimits(rest, titleBox) : NO_LIMITS,
          x,
          y,
          speedX,
          speedY,
        };
      },
    );
  };

  /** Chỗ khối muốn tới khi không bị cầm: trôi, né chuột, bồng bềnh. */
  const getTileGoal = (layer: Layer, aim: Point, index: number): Point => {
    let x = -aim.x * layer.depth;
    let y = -aim.y * layer.depth;
    if (pointer && !held) {
      const awayX = layer.centerX - pointer.x;
      const awayY = layer.centerY - pointer.y;
      const distance = Math.hypot(awayX, awayY) || 1;
      const push = Math.max(0, 1 - distance / REPEL_RADIUS) * REPEL_DISTANCE;
      x += (awayX / distance) * push;
      y += (awayY / distance) * push;
    }
    const { minX, maxX, minY } = layer.limits;
    return {
      x: clamp(x, minX, maxX),
      y: Math.max(y + Math.sin(bobTime * 0.9 + index * 1.7) * BOB_PX, minY),
    };
  };

  /** Trả về mức còn phải di chuyển, để biết khi nào dừng vẽ. */
  const moveTile = (layer: Layer, goal: Point, step: number) => {
    if (held?.layer === layer && pointer) {
      const x = pointer.x - layer.centerX - held.grip.x;
      const y = pointer.y - layer.centerY - held.grip.y;
      layer.speedX += ((x - layer.x) / step - layer.speedX) * 0.3;
      layer.speedY += ((y - layer.y) / step - layer.speedY) * 0.3;
      layer.x = x;
      layer.y = y;
    } else {
      layer.speedX +=
        (-STIFFNESS * (layer.x - goal.x) - DAMPING * layer.speedX) * step;
      layer.speedY +=
        (-STIFFNESS * (layer.y - goal.y) - DAMPING * layer.speedY) * step;
      layer.x += layer.speedX * step;
      layer.y += layer.speedY * step;
    }
    const swing = clamp(layer.speedX * 0.03, -MAX_SWING_DEG, MAX_SWING_DEG);
    layer.element.style.rotate = `${swing.toFixed(2)}deg`;
    return (
      Math.hypot(layer.x - goal.x, layer.y - goal.y) +
      Math.hypot(layer.speedX, layer.speedY) / 20
    );
  };

  const update = (step: number) => {
    const aim = pointer
      ? {
          x: (pointer.x / size.width - 0.5) * 2,
          y: (pointer.y / size.height - 0.5) * 2,
        }
      : { x: 0, y: 0 };
    const share = 1 - LAG ** step;
    let rest = 0;

    layers.forEach((layer, index) => {
      if (layer.isTile) {
        rest = Math.max(
          rest,
          moveTile(layer, getTileGoal(layer, aim, index), step),
        );
      } else {
        const restX = -aim.x * layer.depth - layer.x;
        const restY = -aim.y * layer.depth - layer.y;
        layer.x += restX * share;
        layer.y += restY * share;
        rest = Math.max(rest, Math.abs(restX), Math.abs(restY));
      }
      layer.element.style.translate = `${layer.x.toFixed(2)}px ${layer.y.toFixed(2)}px`;
    });

    const restX = aim.x - tilt.x;
    const restY = aim.y - tilt.y;
    // Laptop đứng yên thì không ghi lại, khỏi phải vẽ lại cả màn hình của nó.
    if (Math.abs(restX) + Math.abs(restY) > 0.002) {
      tilt.x += restX * share;
      tilt.y += restY * share;
      if (laptop) {
        const rotateX = LAPTOP_REST - tilt.y * LAPTOP_TILT;
        const rotateY = tilt.x * LAPTOP_TILT;
        laptop.style.transform = `perspective(1800px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
      }
      if (glare) {
        glare.style.translate = `${(tilt.x * GLARE_SHIFT).toFixed(2)}% 0`;
      }
      rest = Math.max(rest, Math.abs(restX) * 40, Math.abs(restY) * 40);
    }
    return rest;
  };

  const draw = (now: number) => {
    const step = clamp((now - last) / 1000, 0.001, MAX_STEP_S);
    last = now;
    const rest = update(step);
    frame = held || rest > 0.6 ? requestAnimationFrame(draw) : 0;
  };
  const requestDraw = () => {
    if (frame !== 0) return;
    last = performance.now();
    frame = requestAnimationFrame(draw);
  };

  const handleMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const box = hero.getBoundingClientRect();
    if (box.width !== size.width) measure();
    pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
    requestDraw();
  };
  const handleLeave = () => {
    if (held) return;
    pointer = undefined;
    requestDraw();
  };
  const handleDown = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const tile =
      event.target instanceof Element &&
      event.target.closest<HTMLElement>("[data-tile]");
    const layer = layers.find(({ element }) => element === tile);
    if (!layer || !pointer) return;
    event.preventDefault();
    hero.setPointerCapture(event.pointerId);
    held = {
      layer,
      grip: {
        x: pointer.x - layer.centerX - layer.x,
        y: pointer.y - layer.centerY - layer.y,
      },
    };
    layer.element.setAttribute("data-held", "");
    requestDraw();
  };
  const handleUp = () => {
    held?.layer.element.removeAttribute("data-held");
    held = undefined;
    requestDraw();
  };

  const observer = new IntersectionObserver(([{ isIntersecting }]) => {
    stopBob?.();
    stopBob = undefined;
    if (!isIntersecting) return;
    measure();
    stopBob = addTick((seconds, step) => {
      bobTime = seconds;
      if (frame === 0) update(Math.min(step, MAX_STEP_S));
    });
  });

  observer.observe(hero);
  hero.addEventListener("pointermove", handleMove, { passive: true });
  hero.addEventListener("pointerleave", handleLeave);
  hero.addEventListener("pointerdown", handleDown);
  hero.addEventListener("pointerup", handleUp);
  hero.addEventListener("pointercancel", handleUp);
  return () => {
    observer.disconnect();
    stopBob?.();
    hero.removeEventListener("pointermove", handleMove);
    hero.removeEventListener("pointerleave", handleLeave);
    hero.removeEventListener("pointerdown", handleDown);
    hero.removeEventListener("pointerup", handleUp);
    hero.removeEventListener("pointercancel", handleUp);
    cancelAnimationFrame(frame);
  };
}
