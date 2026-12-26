import { Drift } from "./glass/drift";

type GradientColor =
  "sky" | "mist" | "haze" | "peach" | "coral" | "iris" | "plum";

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

// Giữ màu đậm tới gần nửa bán kính rồi mới tan, để ranh giới các mảng rõ mà vẫn
// mềm và không cần filter blur.
const glow = ({ color, at, radius, strength }: Glow) =>
  `radial-gradient(${radius} at ${at}, ${fade(color, strength)} 0%, ` +
  `${fade(color, strength * 0.9)} 34%, ${fade(color, strength * 0.42)} 66%, ` +
  "transparent 100%)";

// Ô nhiễu nhỏ được trình duyệt vẽ một lần rồi lặp lại, chỉ đủ che vệt dải màu.
const noiseTile = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160">' +
    '<filter id="n"><feTurbulence type="fractalNoise" baseFrequency="1.7" ' +
    'numOctaves="1" stitchTiles="stitch"/><feColorMatrix values="' +
    '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.055 0 0 0 -0.01"/></filter>' +
    '<rect width="160" height="160" filter="url(#n)"/></svg>',
)}")`;

// Quầng khai báo trước nằm trên. Mận chỉ là vệt nhỏ sát mép, không nằm dưới chữ.
const layouts = {
  /** Trang chủ: trời xanh phía trên, đào ấm dâng từ dưới, tím ở mép phải. */
  horizon: {
    base: "haze",
    glows: [
      { color: "plum", at: "108% 122%", radius: "26% 34%", strength: 40 },
      { color: "coral", at: "78% 112%", radius: "46% 58%", strength: 100 },
      { color: "peach", at: "30% 116%", radius: "62% 60%", strength: 100 },
      { color: "iris", at: "104% 24%", radius: "42% 66%", strength: 92 },
      { color: "sky", at: "4% 6%", radius: "64% 84%", strength: 100 },
      { color: "mist", at: "52% 0%", radius: "60% 60%", strength: 100 },
    ],
  },
  /** Đăng nhập: màu dồn về một góc, phần còn lại rất nhạt. */
  corner: {
    base: "haze",
    glows: [
      { color: "plum", at: "-10% 118%", radius: "32% 32%", strength: 40 },
      { color: "iris", at: "0% 88%", radius: "56% 50%", strength: 96 },
      { color: "coral", at: "56% 110%", radius: "54% 48%", strength: 100 },
      { color: "peach", at: "94% 92%", radius: "58% 58%", strength: 96 },
      { color: "sky", at: "100% 0%", radius: "78% 62%", strength: 100 },
    ],
  },
  /** Bảng xếp hạng: đào từ trên xuống, xanh và tím hai bên. */
  crest: {
    base: "haze",
    glows: [
      { color: "plum", at: "50% -32%", radius: "26% 40%", strength: 38 },
      { color: "coral", at: "54% -14%", radius: "46% 70%", strength: 100 },
      { color: "peach", at: "42% 4%", radius: "60% 78%", strength: 100 },
      { color: "iris", at: "106% 80%", radius: "48% 84%", strength: 92 },
      { color: "sky", at: "-4% 78%", radius: "62% 92%", strength: 100 },
    ],
  },
  /** Bố cục phụ: dải màu chéo. */
  drift: {
    base: "mist",
    glows: [
      { color: "plum", at: "112% -18%", radius: "26% 40%", strength: 40 },
      { color: "iris", at: "94% 0%", radius: "48% 68%", strength: 96 },
      { color: "peach", at: "66% 56%", radius: "40% 54%", strength: 100 },
      { color: "coral", at: "20% 108%", radius: "50% 58%", strength: 100 },
      { color: "sky", at: "0% 0%", radius: "70% 78%", strength: 100 },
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
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
      style={{ backgroundColor: token(base) }}
    >
      {/* Rộng hơn khung 32px mỗi phía, nên khi dời 25px vẫn không hở mép. */}
      <Drift
        className="absolute -inset-8"
        style={{ backgroundImage: glows.map(glow).join(", ") }}
      />
      <div
        className="absolute inset-0"
        style={{ backgroundImage: noiseTile }}
      />
    </div>
  );
}
