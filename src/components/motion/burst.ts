type BurstKind = "up" | "down" | "save";

const PIECES = 12;
const tones: Record<BurstKind, string[]> = {
  up: ["violet", "iris", "sky", "logo-coral"],
  down: ["rose", "blush-deep", "lilac"],
  save: ["butter", "butter-deep", "coral", "iris"],
};

const between = (min: number, max: number) => min + Math.random() * (max - min);

/** Điểm rơi và nhịp bay của một mảnh: upvote bay lên, downvote rơi xuống, lưu thì tỏa tròn. */
function getFlight(kind: BurstKind, index: number, width: number) {
  if (kind === "save") {
    const angle = (index / PIECES) * Math.PI * 2;
    const reach = between(34, 56);
    return {
      startX: 0,
      x: Math.cos(angle) * reach,
      y: Math.sin(angle) * reach,
      delay: 0,
      duration: between(520, 700),
    };
  }
  const startX = between(-0.42, 0.42) * width;
  const distance = between(38, 88);
  return {
    startX,
    x: startX + between(-14, 14),
    y: kind === "up" ? -distance : distance,
    delay: between(0, 140),
    duration: between(560, 860),
  };
}

/** Vài mảnh nhỏ bung ra từ nút vừa bấm. Tự dọn khi bay xong. */
export function burst(origin: Element, kind: BurstKind) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { left, top, width, height } = origin.getBoundingClientRect();
  const layer = document.createElement("div");
  layer.className = "burst";
  layer.dataset.kind = kind;
  layer.setAttribute("aria-hidden", "true");
  layer.style.left = `${left + width / 2}px`;
  layer.style.top = `${top + height / 2}px`;

  const flights = Array.from({ length: PIECES }, (_, index) => {
    const piece = document.createElement("span");
    const tone = tones[kind][index % tones[kind].length];
    piece.style.background = `var(--vnudocs-${tone})`;
    layer.append(piece);
    return { piece, ...getFlight(kind, index, width) };
  });
  document.body.append(layer);

  const animations = flights.map(({ piece, startX, x, y, delay, duration }) => {
    const size = between(0.7, 1.25);
    return piece.animate(
      [
        {
          transform: `translate(${startX}px, 0) scale(0.3)`,
          opacity: 0,
        },
        { opacity: 1, offset: 0.2 },
        {
          transform: `translate(${(startX + x) / 2}px, ${y * 0.75}px) scale(${size})`,
          opacity: 1,
          offset: 0.55,
        },
        { transform: `translate(${x}px, ${y}px) scale(0.4)`, opacity: 0 },
      ],
      {
        delay,
        duration,
        easing: "cubic-bezier(0.23, 1, 0.32, 1)",
        fill: "both",
      },
    );
  });
  void Promise.allSettled(animations.map(({ finished }) => finished)).then(() =>
    layer.remove(),
  );
}
