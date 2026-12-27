import { describe, expect, it } from "vitest";
import {
  AVATAR_MAX_BYTES,
  clampCrop,
  getAvatarError,
  getDrawnSize,
} from "./avatar-crop";

const webp = Uint8Array.from("RIFF0000WEBPVP8 ", (char) => char.charCodeAt(0));
const png = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);

describe("getAvatarError", () => {
  it("nhận ảnh WebP và PNG đúng nội dung", () => {
    expect(getAvatarError({ name: "a.webp", size: 9, head: webp })).toBe(
      undefined,
    );
    expect(getAvatarError({ name: "a.PNG", size: 9, head: png })).toBe(
      undefined,
    );
  });

  it("từ chối đuôi không khớp nội dung và ảnh quá 5 MB", () => {
    expect(getAvatarError({ name: "a.jpg", size: 9, head: png })).toContain(
      "JPG, PNG hoặc WebP",
    );
    expect(
      getAvatarError({
        name: "a.png",
        size: AVATAR_MAX_BYTES + 1,
        head: png,
      }),
    ).toContain("5 MB");
  });
});

describe("clampCrop", () => {
  const landscape = { width: 400, height: 200 };

  it("ảnh ngang phủ kín vòng tròn theo chiều cao", () => {
    expect(getDrawnSize(landscape, 1)).toEqual({ width: 2, height: 1 });
  });

  it("không cho kéo ảnh hở khỏi vòng tròn", () => {
    expect(clampCrop(landscape, { zoom: 1, x: 3, y: 1 })).toEqual({
      zoom: 1,
      x: 0.5,
      y: 0,
    });
    expect(clampCrop(landscape, { zoom: 2, x: -9, y: 9 })).toEqual({
      zoom: 2,
      x: -1.5,
      y: 0.5,
    });
  });

  it("giữ mức phóng trong khoảng cho phép", () => {
    expect(clampCrop(landscape, { zoom: 0.2, x: 0, y: 0 }).zoom).toBe(1);
    expect(clampCrop(landscape, { zoom: 90, x: 0, y: 0 }).zoom).toBe(4);
  });
});
