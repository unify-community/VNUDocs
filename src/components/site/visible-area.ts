/**
 * Ref callback: ghi phần màn hình không bị bàn phím ảo che vào --visible-top và
 * --visible-height. Cần JavaScript vì trên iOS bàn phím không làm đổi dvh.
 */
export function attachVisibleArea(element: HTMLElement | null) {
  const viewport = window.visualViewport;
  if (element === null || !viewport) return;

  const update = () => {
    // Đang phóng to bằng hai ngón thì kích thước này không nói về bàn phím.
    if (viewport.scale > 1.01) return;
    element.style.setProperty("--visible-top", `${viewport.offsetTop}px`);
    element.style.setProperty("--visible-height", `${viewport.height}px`);
  };

  update();
  viewport.addEventListener("resize", update);
  viewport.addEventListener("scroll", update);
  return () => {
    viewport.removeEventListener("resize", update);
    viewport.removeEventListener("scroll", update);
  };
}
