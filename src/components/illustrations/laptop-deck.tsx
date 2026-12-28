/*
 * Mặt bàn phím nhìn hơi từ trên xuống, tính theo phối cảnh nên phím ở gần thì to
 * hơn phím ở xa. Bề rộng hình bằng bề rộng cả máy.
 */
const WIDTH = 616;
/** Bề rộng cạnh sát bản lề, bằng nắp máy. */
const FAR_WIDTH = 544;
const DECK_HEIGHT = 50;
const LIP_HEIGHT = 13;
const ROWS = 5;
const KEYS_PER_ROW = 14;
/** Bàn phím và bàn rê chiếm khoảng nào, tính từ bản lề (0) tới mép trước (1). */
const KEYS_FROM = 0.1;
const KEYS_TO = 0.62;
const KEYS_HALF = 0.84;
const PAD_FROM = 0.7;
const PAD_TO = 0.94;
const PAD_HALF = 0.21;

/** Điểm trên mặt máy: `side` từ -1 tới 1, `depth` từ bản lề tới mép trước. */
function project(side: number, depth: number): string {
  const width = 1 / (1 / FAR_WIDTH + depth * (1 / WIDTH - 1 / FAR_WIDTH));
  const y = ((width - FAR_WIDTH) / (WIDTH - FAR_WIDTH)) * DECK_HEIGHT;
  return `${(WIDTH / 2 + (side * width) / 2).toFixed(1)} ${y.toFixed(1)}`;
}

function toQuad(left: number, right: number, far: number, near: number) {
  return `M${project(left, far)}L${project(right, far)}L${project(right, near)}L${project(left, near)}Z`;
}

const rowDepth = (KEYS_TO - KEYS_FROM) / ROWS;
const keyWidth = (KEYS_HALF * 2) / KEYS_PER_ROW;

/** Hàng cuối chỉ có phím cách dài ở giữa và vài phím hai bên. */
const spaceRow: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [12, 14],
];
const fullRow = Array.from(
  { length: KEYS_PER_ROW },
  (_, index): [number, number] => [index, index + 1],
);

const keys = Array.from({ length: ROWS }, (_, row) => {
  const far = KEYS_FROM + row * rowDepth;
  return (row === ROWS - 1 ? spaceRow : fullRow)
    .map(([from, to]) =>
      toQuad(
        -KEYS_HALF + from * keyWidth + 0.008,
        -KEYS_HALF + to * keyWidth - 0.008,
        far + 0.012,
        far + rowDepth - 0.018,
      ),
    )
    .join("");
}).join("");

const well = toQuad(
  -KEYS_HALF - 0.012,
  KEYS_HALF + 0.012,
  KEYS_FROM - 0.02,
  KEYS_TO + 0.01,
);
const pad = toQuad(-PAD_HALF, PAD_HALF, PAD_FROM, PAD_TO);
const deck = toQuad(-1, 1, 0, 1);

/** Thân laptop: bản lề, bàn phím, bàn rê và mép trước có khe mở nắp. */
export function LaptopDeck() {
  const bottom = DECK_HEIGHT + LIP_HEIGHT;
  return (
    <svg viewBox={`0 0 ${WIDTH} ${bottom}`} aria-hidden className="laptop-deck">
      <defs>
        <linearGradient id="laptop-deck-top" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--vnudocs-metal-dark)" />
          <stop offset="0.16" stopColor="var(--vnudocs-metal-light)" />
          <stop offset="1" stopColor="var(--vnudocs-metal-bright)" />
        </linearGradient>
        <linearGradient id="laptop-deck-lip" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--color-background-card)" />
          <stop offset="0.18" stopColor="var(--vnudocs-metal-light)" />
          <stop offset="1" stopColor="var(--vnudocs-metal-dark)" />
        </linearGradient>
        <linearGradient id="laptop-deck-shine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0.08" stopColor="white" stopOpacity="0" />
          <stop offset="0.3" stopColor="white" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="white" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={deck} fill="url(#laptop-deck-top)" />
      <path d={deck} fill="url(#laptop-deck-shine)" />
      <path d={well} fill="var(--vnudocs-metal-dark)" opacity="0.55" />
      <path d={keys} fill="var(--vnudocs-screen)" />
      <path
        d={pad}
        fill="var(--vnudocs-metal-bright)"
        stroke="var(--vnudocs-metal-dark)"
        strokeWidth="0.75"
        strokeOpacity="0.7"
      />
      <path
        d={`M0 ${DECK_HEIGHT}H${WIDTH}V${DECK_HEIGHT + 3}Q${WIDTH} ${bottom} ${WIDTH - 26} ${bottom}H26Q0 ${bottom} 0 ${DECK_HEIGHT + 3}Z`}
        fill="url(#laptop-deck-lip)"
      />
      <path
        d={`M${WIDTH / 2 - 46} ${DECK_HEIGHT}h92q-1 5 -8 5h-76q-7 0 -8 -5Z`}
        fill="var(--vnudocs-metal-dark)"
        opacity="0.75"
      />
    </svg>
  );
}
