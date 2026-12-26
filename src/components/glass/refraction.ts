/** Bề rộng dải cong ở mép kính (px). */
export const BEZEL = 20;
/** Độ dời lớn nhất là một nửa số này (px). */
export const SCALE = 40;

const NEUTRAL = 128;

export interface BrowserIdentity {
  userAgent: string;
  userAgentData?: { brands: { brand: string }[] };
}

/**
 * Chỉ nhân Chromium vẽ được SVG filter trong backdrop-filter. CSS.supports vẫn
 * báo đúng ở Safari và Firefox, nên phải nhận diện nhân. Mọi trình duyệt trên
 * iOS đều dùng WebKit và không có "Chrome/" trong user agent.
 */
export function canRefract({
  userAgent,
  userAgentData,
}: BrowserIdentity): boolean {
  if (/iPhone|iPad|iPod/.test(userAgent)) return false;
  if (userAgentData !== undefined) {
    return userAgentData.brands.some(({ brand }) => brand === "Chromium");
  }
  return /Chrome\/\d/.test(userAgent);
}

/**
 * Bản đồ dịch chuyển RGBA cho feDisplacementMap: kênh R là chiều ngang, G là
 * chiều dọc, 128 là đứng yên. Điểm càng sát mép càng lấy hình từ phía trong,
 * nên nội dung bị uốn quanh viền như qua thấu kính.
 */
export function createDisplacementPixels(
  width: number,
  height: number,
  radius: number,
  bezel = BEZEL,
): Uint8ClampedArray<ArrayBuffer> {
  const pixels = new Uint8ClampedArray(width * height * 4);
  const corner = Math.min(radius, width / 2, height / 2);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const fromCenterX = x + 0.5 - width / 2;
      const fromCenterY = y + 0.5 - height / 2;
      // Khoảng cách tới mép của hình chữ nhật bo góc, và hướng ra mép gần nhất.
      const cornerX = Math.abs(fromCenterX) - (width / 2 - corner);
      const cornerY = Math.abs(fromCenterY) - (height / 2 - corner);
      const isCorner = cornerX > 0 && cornerY > 0;
      const reach = isCorner
        ? Math.hypot(cornerX, cornerY)
        : Math.max(cornerX, cornerY);
      const outX = isCorner ? cornerX / reach : cornerX > cornerY ? 1 : 0;
      const outY = isCorner ? cornerY / reach : cornerX > cornerY ? 0 : 1;

      const depth = Math.max(0, corner - reach);
      const bend = depth >= bezel ? 0 : (1 - depth / bezel) ** 2;
      const index = (y * width + x) * 4;
      pixels[index] = NEUTRAL - Math.sign(fromCenterX) * outX * bend * 127;
      pixels[index + 1] = NEUTRAL - Math.sign(fromCenterY) * outY * bend * 127;
      pixels[index + 2] = NEUTRAL;
      pixels[index + 3] = 255;
    }
  }
  return pixels;
}
