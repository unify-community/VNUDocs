import { describe, expect, it } from "vitest";
import { canRefract, createDisplacementPixels } from "./refraction";

const chrome =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";

describe("canRefract", () => {
  it("chỉ nhận trình duyệt nhân Chromium", () => {
    expect(canRefract({ userAgent: chrome })).toBe(true);
    expect(
      canRefract({
        userAgent: chrome,
        userAgentData: { brands: [{ brand: "Chromium" }] },
      }),
    ).toBe(true);
  });

  it.each([
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.0.0 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.0.0 Safari/605.1.15",
  ])("dùng kính mờ thường với %s", (userAgent) => {
    expect(canRefract({ userAgent })).toBe(false);
  });
});

describe("createDisplacementPixels", () => {
  const width = 200;
  const height = 56;
  const pixels = createDisplacementPixels(width, height, 12);
  const at = (x: number, y: number) => [
    ...pixels.slice((y * width + x) * 4, (y * width + x) * 4 + 4),
  ];

  it("giữa kính đứng yên", () => {
    expect(at(100, 28)).toEqual([128, 128, 128, 255]);
  });

  it("mép lấy hình từ phía trong", () => {
    expect(at(0, 28)[0]).toBeGreaterThan(240);
    expect(at(width - 1, 28)[0]).toBeLessThan(16);
    expect(at(100, 0)[1]).toBeGreaterThan(240);
    expect(at(100, height - 1)[1]).toBeLessThan(16);
  });

  it("dịch chuyển giảm dần từ mép vào", () => {
    const column = [0, 5, 10, 15, 20].map((y) => at(100, y)[1] ?? 0);
    expect(column).toEqual(column.toSorted((a, b) => b - a));
    expect(column.at(-1)).toBe(128);
  });
});
