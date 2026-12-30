/**
 * Màn hình cảm ứng không có rê chuột, nên cuộn tới đâu thẻ bật vào tới đó. Dùng
 * Web Animations thay vì đổi thuộc tính: không đụng tới HTML mà React quản lý,
 * và không có JavaScript thì nội dung vẫn hiện sẵn.
 */
const ITEMS = [
  ".type-card",
  ".notice",
  ".month-documents > li",
  ".book-covers > li",
  ".related-grid > li",
  "li:has(> .document-row)",
  ".standings > li",
  ".rewards > div",
].join(", ");

const DURATION = 620;
const STAGGER = 65;
const STAGGER_MAX = 5;
/** Vượt đích một chút rồi lắng lại. */
const SPRING = "cubic-bezier(0.22, 1.3, 0.36, 1)";

/** Phần bên trong thẻ đi sau thẻ một nhịp: giấy rút lên, hai tờ sau xòe ra. */
const PARTS: { selector: string; from: Keyframe }[] = [
  { selector: ".cover-page", from: { translate: "0 16%" } },
  { selector: ".cover-sheet", from: { rotate: "0deg" } },
  { selector: ".book-paper", from: { translate: "0 0.75rem" } },
  { selector: ".scene-near", from: { translate: "0 16px" } },
  { selector: ".scene-mid", from: { translate: "0 8px" } },
  { selector: ".document-picture", from: { rotate: "-7deg", scale: 0.86 } },
  { selector: ".reward-stub", from: { transform: "rotate(-9deg)" } },
];

/** Thẻ nằm nửa trái thì vào từ bên trái, nửa phải từ bên phải, thẻ rộng đi thẳng lên. */
function getStart(item: Element): Keyframe {
  const { left, width } = item.getBoundingClientRect();
  const isWide = width > window.innerWidth * 0.6;
  const side = isWide ? 0 : left + width / 2 < window.innerWidth / 2 ? -1 : 1;
  return {
    opacity: 0,
    translate: `${side * 1.25}rem 2.5rem`,
    rotate: `${side * 3}deg`,
    scale: 0.94,
  };
}

/** Dựng sẵn ở khung đầu và dừng lại, chờ `play`. */
function prepare(item: Element): Animation[] {
  const moves = [
    item.animate([getStart(item), {}], {
      duration: DURATION,
      easing: SPRING,
      fill: "backwards",
    }),
  ];
  for (const { selector, from } of PARTS) {
    for (const part of item.querySelectorAll(selector)) {
      moves.push(
        part.animate([from, {}], {
          delay: 170,
          duration: DURATION + 140,
          easing: SPRING,
          fill: "backwards",
        }),
      );
    }
  }
  moves.forEach((move) => move.pause());
  return moves;
}

export function attachEnter(root: HTMLElement) {
  const isTouch = window.matchMedia(
    "(pointer: coarse) and (prefers-reduced-motion: no-preference)",
  ).matches;
  if (!isTouch) return () => {};

  const known = new WeakSet<Element>();
  const ready = new Map<Element, Animation[]>();

  const play = (item: Element, index: number) => {
    const moves = ready.get(item);
    if (moves === undefined) return;
    ready.delete(item);
    window.setTimeout(
      () => moves.forEach((move) => move.play()),
      Math.min(index, STAGGER_MAX) * STAGGER,
    );
  };

  const entering = new IntersectionObserver(
    (entries) => {
      const arrived = entries.filter(({ isIntersecting }) => isIntersecting);
      arrived.forEach(({ target }, index) => {
        entering.unobserve(target);
        play(target, index);
      });
    },
    { rootMargin: "0px 0px -7% 0px" },
  );

  // Chỉ dựng thẻ trong một màn hình kế tiếp, danh sách dài không tốn bộ nhớ.
  const nearing = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target, boundingClientRect } of entries) {
        if (!isIntersecting) continue;
        nearing.unobserve(target);
        if (boundingClientRect.top < window.innerHeight) continue;
        ready.set(target, prepare(target));
        entering.observe(target);
      }
    },
    { rootMargin: "0px 0px 100% 0px" },
  );

  const find = (node: Element) => [
    ...(node.matches(ITEMS) ? [node] : []),
    ...node.querySelectorAll(ITEMS),
  ];

  for (const item of find(root)) {
    known.add(item);
    nearing.observe(item);
  }

  // Sang trang khác hay lọc lại: thẻ mới nằm sẵn trong màn hình vào lần lượt.
  const added = new MutationObserver((records) => {
    const items = records
      .flatMap(({ addedNodes }) => [...addedNodes])
      .filter((node) => node instanceof Element && node.isConnected)
      .flatMap((node) => find(node as Element))
      .filter((item) => !known.has(item));
    let shown = 0;
    for (const item of new Set(items)) {
      known.add(item);
      const { top, bottom, width } = item.getBoundingClientRect();
      if (width > 0 && bottom > 0 && top < window.innerHeight) {
        ready.set(item, prepare(item));
        play(item, shown++);
      } else {
        nearing.observe(item);
      }
    }
    for (const item of ready.keys()) {
      if (!item.isConnected) ready.delete(item);
    }
  });
  added.observe(root, { childList: true, subtree: true });

  return () => {
    added.disconnect();
    nearing.disconnect();
    entering.disconnect();
    ready.forEach((moves) => moves.forEach((move) => move.cancel()));
  };
}
