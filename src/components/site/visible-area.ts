/**
 * Ghi phần màn hình không bị bàn phím ảo che vào --visible-top và
 * --visible-height của mọi cửa sổ nổi, kể cả cửa sổ đang đóng. Cần JavaScript
 * vì trên iOS bàn phím không làm đổi dvh.
 */
export function attachVisibleArea() {
  const viewport = window.visualViewport;
  if (!viewport) return;

  const update = () => {
    // Đang phóng to bằng hai ngón thì kích thước này không nói về bàn phím.
    if (viewport.scale > 1.01) return;
    for (const card of document.querySelectorAll<HTMLElement>(
      "dialog.floating-card",
    )) {
      card.style.setProperty("--visible-top", `${viewport.offsetTop}px`);
      card.style.setProperty("--visible-height", `${viewport.height}px`);
    }
  };

  // Chưa có bàn phím thì CSS dùng dvh, không cần ghi gì lúc mở trang.
  viewport.addEventListener("resize", update);
  viewport.addEventListener("scroll", update);
  return () => {
    viewport.removeEventListener("resize", update);
    viewport.removeEventListener("scroll", update);
  };
}
