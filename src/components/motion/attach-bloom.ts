/**
 * Ghi chỗ chuột đi vào hoặc đi ra của nút, để màu trong controls.css loang ra và
 * rút về đúng chỗ đó.
 */
export function attachBloom(root: HTMLElement) {
  const handleCross = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || !(event.target instanceof Element))
      return;
    const button = event.target.closest<HTMLElement>(".astryx-button");
    // Chuột chỉ đi giữa các phần bên trong nút thì màu đã loang rồi.
    if (button === null || button.contains(event.relatedTarget as Node | null))
      return;
    const { left, top, width, height } = button.getBoundingClientRect();
    const toPercent = (value: number, size: number) =>
      `${(Math.min(1, Math.max(0, value / size)) * 100).toFixed(1)}%`;
    button.style.setProperty(
      "--bloom-x",
      toPercent(event.clientX - left, width),
    );
    button.style.setProperty(
      "--bloom-y",
      toPercent(event.clientY - top, height),
    );
  };
  root.addEventListener("pointerover", handleCross, { passive: true });
  root.addEventListener("pointerout", handleCross, { passive: true });
  return () => {
    root.removeEventListener("pointerover", handleCross);
    root.removeEventListener("pointerout", handleCross);
  };
}
