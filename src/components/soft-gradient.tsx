/** Một quầng màu: tâm, bán kính ngang x dọc, màu ở tâm rồi tan hết. */
interface Glow {
  at: string;
  radius: string;
  core: string;
}

const color = (name: string) => `var(--vnudocs-${name})`;

const toLayer = ({ at, radius, core }: Glow) =>
  `radial-gradient(${radius} at ${at}, ${color(core)}, transparent)`;

// Ô nhiễu nhỏ được trình duyệt vẽ một lần rồi lặp lại, chỉ đủ che vệt dải màu.
const noiseTile = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160">' +
    '<filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" ' +
    'numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="' +
    '0 0 0 0 0.12  0 0 0 0 0.08  0 0 0 0 0.3  0.14 0 0 0 -0.05"/></filter>' +
    '<rect width="160" height="160" filter="url(#n)"/></svg>',
)}")`;

// Quầng khai báo trước nằm trên.
const layouts = {
  /**
   * Nền chung của cả trang. Màu nhạt nhất định: chữ phụ nằm trực tiếp trên quầng
   * nào cũng phải đạt 4.5:1. Dải lụa chuyển động vẽ chồng lên trên, xem
   * `site/attach-silk.ts`.
   */
  aurora: {
    base: `linear-gradient(160deg, ${color("aurora-ice")}, ${color("haze")} 45%, ${color("aurora-cream")})`,
    glows: [
      { at: "8% 12%", radius: "46% 52%", core: "aurora-sky" },
      { at: "88% 6%", radius: "44% 50%", core: "aurora-iris" },
      { at: "98% 74%", radius: "40% 46%", core: "aurora-rose" },
      { at: "2% 86%", radius: "42% 44%", core: "aurora-peach" },
      { at: "48% 106%", radius: "56% 46%", core: "aurora-lavender" },
    ],
  },
  /** Bảng xếp hạng: nền tím đậm, chữ trên nền này là trắng. */
  dusk: {
    base: `linear-gradient(${color("plum")}, ${color("plum")})`,
    glows: [
      { at: "12% 14%", radius: "56% 70%", core: "violet-soft" },
      { at: "96% 70%", radius: "44% 64%", core: "wine" },
      { at: "62% 20%", radius: "40% 56%", core: "violet" },
    ],
  },
} satisfies Record<string, { base: string; glows: Glow[] }>;

export type SoftGradientLayout = keyof typeof layouts;

/**
 * Nền trang trí, phủ kín phần tử cha có `relative` và `isolate`. Chữ trên aurora
 * là mực, trên dusk là trắng (đặt lớp `on-dark` ở cha). Mọi quầng nằm trong một
 * phần tử đứng yên nên trình duyệt chỉ vẽ một lần.
 */
export function SoftGradient({ layout }: { layout: SoftGradientLayout }) {
  const { base, glows } = layouts[layout];
  return (
    <div
      aria-hidden
      className="soft-gradient"
      style={{
        backgroundImage: [noiseTile, ...glows.map(toLayer), base].join(", "),
      }}
    />
  );
}
