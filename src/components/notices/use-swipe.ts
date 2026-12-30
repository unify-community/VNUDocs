import { useRef, type TouchEvent } from "react";

const MIN_DISTANCE = 56;
/** Sát mép màn hình là chỗ của cử chỉ quay lại của hệ điều hành. */
const EDGE = 24;

/** Vuốt ngang bằng một ngón. Bỏ qua dãy ảnh và video vì chúng tự nhận vuốt. */
export function useSwipe(onSwipe: (direction: "left" | "right") => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: ({ touches, target }: TouchEvent) => {
      const { clientX: x, clientY: y } = touches[0];
      const isTaken =
        target instanceof Element && target.closest(".notice-cover") !== null;
      const isAtEdge = x < EDGE || x > window.innerWidth - EDGE;
      start.current =
        touches.length > 1 || isTaken || isAtEdge ? null : { x, y };
    },
    onTouchEnd: ({ changedTouches }: TouchEvent) => {
      if (start.current === null) return;
      const moveX = changedTouches[0].clientX - start.current.x;
      const moveY = changedTouches[0].clientY - start.current.y;
      start.current = null;
      if (Math.abs(moveX) < MIN_DISTANCE) return;
      if (Math.abs(moveX) < Math.abs(moveY) * 1.8) return;
      onSwipe(moveX < 0 ? "left" : "right");
    },
    onTouchCancel: () => {
      start.current = null;
    },
  };
}
