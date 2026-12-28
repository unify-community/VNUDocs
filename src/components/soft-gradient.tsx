import type { CSSProperties } from "react";
import { Drift } from "./glass/drift";

/** Một quầng màu: tâm, bán kính ngang x dọc, màu ở tâm rồi màu ở điểm giữa. */
interface Glow {
  at: string;
  radius: string;
  core: string;
  middle?: { color: string; stop: string };
}

const color = (name: string) => `var(--vnudocs-${name})`;

/** Quầng tan hết trong khung của chính nó, nên trôi tới đâu cũng không lộ mép. */
function getGlowStyle({ at, radius, core, middle }: Glow): CSSProperties {
  const [x, y] = at.split(" ");
  const [radiusX, radiusY] = radius.split(" ");
  const stops = [`${color(core)} 0%`];
  if (middle) stops.push(`${color(middle.color)} ${middle.stop}`);
  return {
    left: `calc(${x} - ${radiusX})`,
    top: `calc(${y} - ${radiusY})`,
    width: `calc(2 * ${radiusX})`,
    height: `calc(2 * ${radiusY})`,
    backgroundImage: `radial-gradient(closest-side, ${stops.join(", ")}, transparent)`,
  };
}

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
   * Nền chung của cả trang, đứng yên khi cuộn. Màu nhạt nhất định: chữ phụ nằm
   * trực tiếp trên quầng nào cũng phải đạt 4.5:1.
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
    base: color("plum"),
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
 * là mực, trên dusk là trắng (đặt lớp `on-dark` ở cha). Có `fade` thì nền trong
 * suốt dần về phía hai mép, để lộ màu của cha.
 */
export function SoftGradient({
  layout,
  fade,
}: {
  layout: SoftGradientLayout;
  fade?: "both";
}) {
  const { base, glows } = layouts[layout];
  return (
    <div
      aria-hidden
      data-fade={fade}
      className="soft-gradient"
      style={{ background: base }}
    >
      <Drift className="absolute inset-0">
        {glows.toReversed().map((glow) => (
          <span key={glow.at} className="glow" style={getGlowStyle(glow)} />
        ))}
      </Drift>
      <div
        className="absolute inset-0"
        style={{ backgroundImage: noiseTile }}
      />
    </div>
  );
}
