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
    '0 0 0 0 0.12  0 0 0 0 0.08  0 0 0 0 0.3  0.2 0 0 0 -0.07"/></filter>' +
    '<rect width="160" height="160" filter="url(#n)"/></svg>',
)}")`;

// Quầng khai báo trước nằm trên.
const layouts = {
  /** Trang chủ: đào bên trái, tím bên phải, trời xanh phía trên, giữa sáng. */
  horizon: {
    base: `linear-gradient(${color("sky-soft")}, ${color("mist")} 70%, ${color("haze")})`,
    glows: [
      { at: "50% 30%", radius: "38% 30%", core: "haze" },
      {
        at: "2% 34%",
        radius: "44% 52%",
        core: "coral",
        middle: { color: "coral-mid", stop: "34%" },
      },
      {
        at: "100% 22%",
        radius: "46% 50%",
        core: "iris",
        middle: { color: "iris-soft", stop: "38%" },
      },
      {
        at: "34% -4%",
        radius: "60% 40%",
        core: "sky-bright",
        middle: { color: "sky-mid", stop: "45%" },
      },
      { at: "88% 78%", radius: "50% 40%", core: "blush-deep" },
      { at: "12% 86%", radius: "50% 40%", core: "sky-mid" },
    ],
  },
  /** Dải đầu trang: cùng ba quầng với trang chủ, chân dải nhạt dần về nền trang. */
  band: {
    base: `linear-gradient(${color("sky-soft")}, ${color("mist")} 60%, ${color("haze")})`,
    glows: [
      {
        at: "0% 40%",
        radius: "44% 90%",
        core: "coral",
        middle: { color: "coral-mid", stop: "34%" },
      },
      {
        at: "100% 20%",
        radius: "46% 90%",
        core: "iris",
        middle: { color: "iris-soft", stop: "38%" },
      },
      {
        at: "40% -10%",
        radius: "60% 80%",
        core: "sky-bright",
        middle: { color: "sky-mid", stop: "45%" },
      },
    ],
  },
  /** Đăng nhập: màu dồn về một góc, phần còn lại rất nhạt. */
  corner: {
    base: color("haze"),
    glows: [
      {
        at: "0% 88%",
        radius: "56% 50%",
        core: "iris",
        middle: { color: "iris-soft", stop: "38%" },
      },
      {
        at: "56% 110%",
        radius: "54% 48%",
        core: "coral",
        middle: { color: "coral-mid", stop: "34%" },
      },
      { at: "94% 92%", radius: "58% 58%", core: "blush" },
      { at: "100% 0%", radius: "78% 62%", core: "sky-mid" },
    ],
  },
  /** Bảng tin ở trang chủ: nắng chiều nhạt, không có màu nền riêng. */
  dawn: {
    base: "transparent",
    glows: [
      { at: "14% 40%", radius: "46% 56%", core: "blush" },
      { at: "88% 34%", radius: "44% 52%", core: "butter-soft" },
      { at: "56% 74%", radius: "56% 48%", core: "lilac" },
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
 * Nền trang trí, phủ kín phần tử cha có `relative` và `isolate`. Chữ trên
 * horizon, band, corner và dawn là mực, trên dusk là trắng (đặt lớp `on-dark` ở
 * cha). Có `fade` thì nền trong suốt dần về phía mép đó, để lộ màu của cha.
 */
export function SoftGradient({
  layout,
  fade,
}: {
  layout: SoftGradientLayout;
  fade?: "bottom" | "both";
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
