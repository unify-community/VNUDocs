const ITEM = "[data-nav-item]";
/** Lướt ngang qua một mục nhanh hơn chừng này thì viên nền không chạy theo. */
const FOLLOW_MS = 90;
/** Rời chuột thì đợi một nhịp rồi mới về trang hiện tại. */
const RETURN_MS = 280;

/**
 * Ref callback cho thanh điều hướng: một viên nền trượt theo mục đang rê chuột
 * hay đang focus, không có thì nằm ở trang hiện tại. Mặt viên nền phủ cả thanh
 * và được cắt bằng clip-path, nên trượt mà không phải tính lại bố cục.
 */
export function attachNavPill(nav: HTMLElement | null) {
  const pill = nav?.querySelector<HTMLElement>(".nav-pill");
  const face = pill?.querySelector<HTMLElement>(".nav-pill-face");
  if (!nav || !pill || !face) return;
  let timer = 0;
  let hovered: Element | null = null;
  let focused: Element | null = null;

  const update = () => {
    const current = nav.querySelector(`${ITEM}[aria-current]`);
    const target = hovered ?? focused ?? current;
    nav.toggleAttribute("data-away", target !== current);
    const item = target instanceof HTMLElement ? target : null;
    // Màn hình hẹp ẩn các mục này đi.
    if (item === null || item.offsetWidth === 0) {
      delete pill.dataset.shown;
      return;
    }
    const outer = pill.getBoundingClientRect();
    const { top, right, bottom, left, height } = item.getBoundingClientRect();
    const edges = [
      top - outer.top,
      outer.right - right,
      outer.bottom - bottom,
      left - outer.left,
    ];
    const clip = `inset(${edges.map((edge) => `${edge.toFixed(1)}px`).join(" ")} round ${height / 2}px)`;
    if (pill.dataset.shown === undefined) {
      // Vừa hiện ra thì đứng ngay đúng chỗ, không trượt từ vị trí cũ tới.
      face.style.transition = "none";
      face.style.clipPath = clip;
      face.getBoundingClientRect();
      face.style.transition = "";
      pill.dataset.shown = "";
    } else {
      face.style.clipPath = clip;
    }
  };

  const findItem = (event: Event) =>
    event.target instanceof Element ? event.target.closest(ITEM) : null;
  const follow = (item: Element | null) => {
    window.clearTimeout(timer);
    if (item === hovered) return;
    timer = window.setTimeout(
      () => {
        hovered = item;
        update();
      },
      item === null ? RETURN_MS : FOLLOW_MS,
    );
  };
  const handleOver = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    follow(findItem(event));
  };
  const handleLeave = () => follow(null);
  const handleFocusIn = (event: FocusEvent) => {
    const item = findItem(event);
    focused = item?.matches(":focus-visible") ? item : null;
    update();
  };
  const handleFocusOut = () => {
    focused = null;
    update();
  };

  nav.dataset.pill = "";
  nav.addEventListener("pointerover", handleOver);
  nav.addEventListener("pointerleave", handleLeave);
  nav.addEventListener("focusin", handleFocusIn);
  nav.addEventListener("focusout", handleFocusOut);
  // Chữ tải xong hay đổi "Đăng nhập" thành avatar đều làm các mục dời chỗ.
  const resize = new ResizeObserver(update);
  resize.observe(nav);
  const current = new MutationObserver(update);
  current.observe(nav, { subtree: true, attributeFilter: ["aria-current"] });
  update();
  return () => {
    window.clearTimeout(timer);
    delete nav.dataset.pill;
    delete nav.dataset.away;
    nav.removeEventListener("pointerover", handleOver);
    nav.removeEventListener("pointerleave", handleLeave);
    nav.removeEventListener("focusin", handleFocusIn);
    nav.removeEventListener("focusout", handleFocusOut);
    resize.disconnect();
    current.disconnect();
  };
}
