/**
 * Đưa focus tới phần tử sau khi cửa sổ đã đóng xong. Cửa sổ trả focus về nút đã
 * mở nó, mà nút đó có thể vừa biến mất cùng mục đã xử lý.
 */
export function focusSoon(getTarget: () => HTMLElement | null) {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => getTarget()?.focus()),
  );
}
