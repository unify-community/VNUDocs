import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";

/** Chụm tay phóng được to hơn nút bấm, vì trang trên điện thoại nhỏ. */
const MIN_PINCH_ZOOM = 50;
const MAX_PINCH_ZOOM = 300;
const DOUBLE_TAP_ZOOM = 200;
const FIT_ZOOM = 100;

const TAP_MOVE = 10;
const TAP_MS = 300;
const DOUBLE_TAP_MS = 350;
const DOUBLE_TAP_DISTANCE = 40;
/** Vuốt qua phần này của khung, hoặc vuốt nhanh, thì sang trang. */
const SWIPE_RATIO = 0.25;
const SWIPE_SPEED = 0.35;
/** Kéo ở trang đầu và trang cuối thì trang chỉ nhích theo một phần. */
const EDGE_RESISTANCE = 0.25;
const SETTLE_MS = 180;
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

interface Point {
  x: number;
  y: number;
}

type Gesture =
  | {
      kind: "touch" | "swipe";
      start: Point;
      startedAt: number;
      offset: number;
      canSwipe: boolean;
    }
  | {
      kind: "pinch";
      distance: number;
      center: Point;
      last: Point;
      /** Điểm trên trang nằm giữa hai ngón, tính theo phần của trang. */
      anchor: Point;
      scale: number;
    }
  | { kind: "ignored" };

const toPoint = ({ clientX, clientY }: Touch): Point => ({
  x: clientX,
  y: clientY,
});
const getDistance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const getCenter = (a: Point, b: Point): Point => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function getAnchor(paper: HTMLElement, { x, y }: Point): Point {
  const box = paper.getBoundingClientRect();
  return { x: (x - box.left) / box.width, y: (y - box.top) / box.height };
}

interface PageGestureOptions {
  stageRef: RefObject<HTMLElement | null>;
  paperRef: RefObject<HTMLElement | null>;
  page: number;
  pageCount: number;
  zoom: number;
  onPage: (page: number) => void;
  onZoom: (zoom: number) => void;
}

/**
 * Cử chỉ trên màn hình cảm ứng: vuốt ngang sang trang, chụm hai ngón và chạm
 * đúp để phóng to. Cuộn dọc và kéo trang đang phóng to để trình duyệt tự làm.
 */
export function usePageGestures({
  stageRef,
  paperRef,
  page,
  pageCount,
  zoom,
  onPage,
  onZoom,
}: PageGestureOptions) {
  const gestureRef = useRef<Gesture>({ kind: "ignored" });
  const lastTapRef = useRef<{ point: Point; at: number } | null>(null);
  /** Sau khi đổi mức phóng, điểm này của trang phải nằm lại đúng dưới ngón tay. */
  const keepRef = useRef<{ anchor: Point; point: Point } | null>(null);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const paper = paperRef.current;
    const keep = keepRef.current;
    keepRef.current = null;
    if (stage === null || paper === null || keep === null) return;
    paper.style.transform = "";
    const box = paper.getBoundingClientRect();
    stage.scrollBy({
      left: box.left + keep.anchor.x * box.width - keep.point.x,
      top: box.top + keep.anchor.y * box.height - keep.point.y,
      behavior: "instant",
    });
  }, [zoom, stageRef, paperRef]);

  const zoomAt = (next: number, anchor: Point, point: Point) => {
    const paper = paperRef.current;
    if (paper === null) return;
    const target = Math.round(clamp(next, MIN_PINCH_ZOOM, MAX_PINCH_ZOOM));
    if (target === zoom) {
      paper.style.transform = "";
      return;
    }
    keepRef.current = { anchor, point };
    onZoom(target);
  };

  const startPinch = (first: Touch, second: Touch) => {
    const paper = paperRef.current;
    if (paper === null) return;
    paper.style.transform = "";
    const [a, b] = [toPoint(first), toPoint(second)];
    const center = getCenter(a, b);
    const anchor = getAnchor(paper, center);
    paper.style.transformOrigin = `${anchor.x * 100}% ${anchor.y * 100}%`;
    gestureRef.current = {
      kind: "pinch",
      distance: Math.max(1, getDistance(a, b)),
      center,
      last: center,
      anchor,
      scale: 1,
    };
  };

  const settle = async (
    offset: number,
    target: number,
    onDone?: () => void,
  ) => {
    const paper = paperRef.current;
    if (paper === null) return;
    paper.style.transform = `translateX(${target}px)`;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      await paper
        .animate([{ transform: `translateX(${offset}px)` }, {}], {
          duration: SETTLE_MS,
          easing: EASE_OUT,
        })
        // Hủy giữa chừng thì chuyển thẳng tới trạng thái cuối.
        .finished.catch(() => undefined);
    }
    // Trang mới phải vào chỗ trước khi giấy trở về, không thì trang cũ nháy lại.
    if (onDone !== undefined) flushSync(onDone);
    paper.style.transform = "";
  };

  const finishTap = (point: Point, event: TouchEvent) => {
    const paper = paperRef.current;
    const last = lastTapRef.current;
    const isDouble =
      last !== null &&
      event.timeStamp - last.at < DOUBLE_TAP_MS &&
      getDistance(last.point, point) < DOUBLE_TAP_DISTANCE;
    lastTapRef.current = isDouble ? null : { point, at: event.timeStamp };
    if (!isDouble || paper === null) return;
    if (event.cancelable) event.preventDefault();
    zoomAt(
      zoom > FIT_ZOOM ? FIT_ZOOM : DOUBLE_TAP_ZOOM,
      getAnchor(paper, point),
      point,
    );
  };

  const handleStart = useEffectEvent((event: TouchEvent) => {
    const [first, second] = event.touches;
    if (first === undefined) return;
    if (second !== undefined) {
      if (event.touches.length > 2) return;
      // Chỉ chặn cử chỉ hai ngón, một ngón vẫn để trang web cuộn.
      if (event.cancelable) event.preventDefault();
      startPinch(first, second);
      return;
    }
    const stage = stageRef.current;
    gestureRef.current = {
      kind: "touch",
      start: toPoint(first),
      startedAt: event.timeStamp,
      offset: 0,
      canSwipe: stage !== null && stage.scrollWidth <= stage.clientWidth,
    };
  });

  const handleMove = useEffectEvent((event: TouchEvent) => {
    const gesture = gestureRef.current;
    const paper = paperRef.current;
    const [first, second] = event.touches;
    if (paper === null || first === undefined) return;
    if (gesture.kind === "pinch") {
      if (second === undefined) return;
      if (event.cancelable) event.preventDefault();
      const [a, b] = [toPoint(first), toPoint(second)];
      const scale = clamp(
        getDistance(a, b) / gesture.distance,
        MIN_PINCH_ZOOM / zoom,
        MAX_PINCH_ZOOM / zoom,
      );
      const center = getCenter(a, b);
      gestureRef.current = { ...gesture, scale, last: center };
      paper.style.transform = `translate(${center.x - gesture.center.x}px, ${center.y - gesture.center.y}px) scale(${scale})`;
      return;
    }
    if (gesture.kind === "ignored") return;
    const { start, canSwipe } = gesture;
    const x = first.clientX - start.x;
    const y = first.clientY - start.y;
    if (gesture.kind === "touch") {
      if (Math.hypot(x, y) < TAP_MOVE) return;
      if (!canSwipe || Math.abs(x) < Math.abs(y) * 1.2) {
        gestureRef.current = { kind: "ignored" };
        return;
      }
    }
    if (event.cancelable) event.preventDefault();
    const target = page + (x < 0 ? 1 : -1);
    const isEnd = target < 1 || target > pageCount;
    const offset = isEnd ? x * EDGE_RESISTANCE : x;
    gestureRef.current = { ...gesture, kind: "swipe", offset };
    paper.style.transform = `translateX(${offset}px)`;
  });

  const handleEnd = useEffectEvent((event: TouchEvent) => {
    const gesture = gestureRef.current;
    const [touch] = event.changedTouches;
    const stage = stageRef.current;
    if (stage === null || touch === undefined) return;
    if (gesture.kind === "pinch") {
      gestureRef.current = { kind: "ignored" };
      lastTapRef.current = null;
      zoomAt(zoom * gesture.scale, gesture.anchor, gesture.last);
      return;
    }
    if (event.touches.length > 0) return;
    gestureRef.current = { kind: "ignored" };
    if (gesture.kind === "touch") {
      if (event.timeStamp - gesture.startedAt < TAP_MS) {
        finishTap(toPoint(touch), event);
      }
      return;
    }
    if (gesture.kind !== "swipe") return;
    const { offset, startedAt } = gesture;
    const direction = offset < 0 ? 1 : -1;
    const target = page + direction;
    const speed = Math.abs(offset) / Math.max(1, event.timeStamp - startedAt);
    const isFar =
      Math.abs(offset) > stage.clientWidth * SWIPE_RATIO || speed > SWIPE_SPEED;
    if (isFar && target >= 1 && target <= pageCount) {
      void settle(offset, -direction * stage.clientWidth, () => onPage(target));
    } else {
      void settle(offset, 0);
    }
  });

  const handleCancel = useEffectEvent(() => {
    const gesture = gestureRef.current;
    gestureRef.current = { kind: "ignored" };
    if (gesture.kind !== "ignored" && paperRef.current !== null) {
      paperRef.current.style.transform = "";
    }
  });

  useEffect(() => {
    const stage = stageRef.current;
    if (stage === null) return;
    const controller = new AbortController();
    const { signal } = controller;
    const start = (event: TouchEvent) => handleStart(event);
    const move = (event: TouchEvent) => handleMove(event);
    const end = (event: TouchEvent) => handleEnd(event);
    // Mặc định trình duyệt coi các sự kiện này là passive, không chặn được.
    stage.addEventListener("touchstart", start, { signal, passive: false });
    stage.addEventListener("touchmove", move, { signal, passive: false });
    stage.addEventListener("touchend", end, { signal, passive: false });
    stage.addEventListener("touchcancel", () => handleCancel(), { signal });
    return () => controller.abort();
  }, [stageRef]);
}
