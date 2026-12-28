const PIECES = 28;
const tones = ["coral", "butter", "sky", "lilac", "violet", "blush"];

const between = (min: number, max: number) => min + Math.random() * (max - min);

/** Giấy vụn bung ra từ giữa `origin` rồi rơi xuống. Tự dọn khi rơi xong. */
export function burstConfetti(origin: Element) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { left, top, width, height } = origin.getBoundingClientRect();
  const layer = document.createElement("div");
  layer.className = "confetti";
  layer.setAttribute("aria-hidden", "true");
  layer.style.left = `${left + width / 2}px`;
  layer.style.top = `${top + height / 3}px`;

  const flights = Array.from({ length: PIECES }, (_, index) => {
    const piece = document.createElement("span");
    piece.style.background = `var(--vnudocs-${tones[index % tones.length]})`;
    layer.append(piece);
    const x = between(-190, 190);
    const turn = between(-540, 540);
    return { piece, x, turn, peak: between(-190, -70) };
  });
  document.body.append(layer);

  const animations = flights.map(({ piece, x, turn, peak }) =>
    piece.animate(
      [
        { transform: "translate(0, 0) scale(0.4)", easing: "ease-out" },
        {
          transform: `translate(${x * 0.7}px, ${peak}px) rotate(${turn / 2}deg)`,
          easing: "ease-in",
          offset: 0.35,
        },
        {
          transform: `translate(${x}px, ${between(160, 300)}px) rotate(${turn}deg)`,
          opacity: 0,
        },
      ],
      { duration: between(1100, 1800), fill: "forwards" },
    ),
  );
  void Promise.allSettled(animations.map(({ finished }) => finished)).then(() =>
    layer.remove(),
  );
}
