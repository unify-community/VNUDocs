type GradientColor =
  | "sky"
  | "mist"
  | "haze"
  | "peach"
  | "coral"
  | "iris"
  | "plum";

/** Một quầng màu: vị trí tâm, bán kính ngang x dọc và độ đậm ở tâm (%). */
interface Glow {
  color: GradientColor;
  at: string;
  radius: string;
  strength: number;
}

const token = (color: GradientColor) => `var(--vnudocs-gradient-${color})`;

const fade = (color: GradientColor, percent: number) =>
  `color-mix(in srgb, ${token(color)} ${percent}%, transparent)`;

// Bốn điểm dừng giảm dần gần giống đường cong mờ, nên không cần filter blur.
const glow = ({ color, at, radius, strength }: Glow) =>
  `radial-gradient(${radius} at ${at}, ${fade(color, strength)} 0%, ` +
  `${fade(color, strength * 0.72)} 30%, ${fade(color, strength * 0.26)} 65%, ` +
  "transparent 100%)";

// Ô nhiễu nhỏ được trình duyệt vẽ một lần rồi lặp lại, che vệt dải màu.
const noiseTile = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128">' +
    '<filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" ' +
    'numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="' +
    '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.32 0 0 0 -0.12"/></filter>' +
    '<rect width="128" height="128" filter="url(#n)"/></svg>',
)}")`;

// Quầng khai báo trước nằm trên. Mận chỉ là vệt nhỏ sát mép, không nằm dưới chữ.
const layouts = {
  /** Trang chủ: trời xanh phía trên, đào ấm dâng từ dưới. */
  horizon: {
    base: "mist",
    glows: [
      { color: "plum", at: "106% 116%", radius: "30% 38%", strength: 46 },
      { color: "coral", at: "80% 108%", radius: "52% 62%", strength: 95 },
      { color: "peach", at: "38% 112%", radius: "70% 66%", strength: 100 },
      { color: "iris", at: "102% 34%", radius: "38% 60%", strength: 60 },
      { color: "haze", at: "46% 40%", radius: "62% 46%", strength: 100 },
      { color: "sky", at: "8% 0%", radius: "72% 80%", strength: 100 },
    ],
  },
  /** Đăng nhập: màu dồn về một góc, phần còn lại rất nhạt. */
  corner: {
    base: "haze",
    glows: [
      { color: "plum", at: "-10% 114%", radius: "36% 34%", strength: 46 },
      { color: "iris", at: "6% 84%", radius: "62% 46%", strength: 80 },
      { color: "coral", at: "48% 104%", radius: "62% 44%", strength: 90 },
      { color: "peach", at: "82% 88%", radius: "70% 56%", strength: 90 },
      { color: "sky", at: "100% 0%", radius: "90% 60%", strength: 90 },
    ],
  },
  /** Bảng xếp hạng: đào từ trên xuống, xanh hai bên. */
  crest: {
    base: "haze",
    glows: [
      { color: "plum", at: "50% -28%", radius: "30% 42%", strength: 44 },
      { color: "coral", at: "52% -10%", radius: "52% 76%", strength: 92 },
      { color: "peach", at: "46% 10%", radius: "72% 88%", strength: 90 },
      { color: "sky", at: "0% 70%", radius: "56% 92%", strength: 100 },
      { color: "iris", at: "104% 88%", radius: "44% 78%", strength: 62 },
    ],
  },
  /** Bố cục phụ: dải màu chéo cho trang chủ hoặc trạng thái khác. */
  drift: {
    base: "sky",
    glows: [
      { color: "plum", at: "110% -16%", radius: "30% 44%", strength: 46 },
      { color: "iris", at: "88% 6%", radius: "46% 66%", strength: 78 },
      { color: "peach", at: "64% 46%", radius: "46% 58%", strength: 95 },
      { color: "coral", at: "28% 100%", radius: "46% 56%", strength: 72 },
      { color: "haze", at: "20% 30%", radius: "56% 70%", strength: 90 },
    ],
  },
} satisfies Record<string, { base: GradientColor; glows: Glow[] }>;

export type SoftGradientLayout = keyof typeof layouts;

/**
 * Nền trang trí, phủ kín phần tử cha có `relative`. Chỉ dùng ở trang chủ, đăng
 * nhập và bảng xếp hạng. Chữ đặt trên nền này phải là màu chữ chính.
 */
export function SoftGradient({ layout }: { layout: SoftGradientLayout }) {
  const { base, glows } = layouts[layout];
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 rounded-[inherit]"
      style={{
        backgroundColor: token(base),
        backgroundImage: [noiseTile, ...glows.map(glow)].join(", "),
      }}
    />
  );
}
