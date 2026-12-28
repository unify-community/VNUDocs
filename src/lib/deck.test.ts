import { describe, expect, it } from "vitest";
import { fillRing, getBookPose, wrapOffset } from "./deck";

describe("fillRing", () => {
  it("giữ nguyên khi đủ sách", () => {
    const books = Array.from({ length: 15 }, (_, index) => index);
    expect(fillRing(books)).toEqual(books);
  });

  it("lặp lại đúng thứ tự khi ít sách", () => {
    expect(fillRing(["a", "b", "c", "d"]).join("")).toBe("abcdabcdabcd");
  });

  it("vài cuốn thì không lặp", () => {
    expect(fillRing(["a", "b"])).toEqual(["a", "b"]);
    expect(fillRing([])).toEqual([]);
  });
});

describe("wrapOffset", () => {
  it("đi hết một vòng thì về đúng cuốn cũ, cả hai chiều", () => {
    for (const turns of [-3, -1, 1, 40]) {
      expect(wrapOffset(2 + turns * 15, 15)).toBeCloseTo(2);
    }
  });

  it("lấy đường gần nhất", () => {
    expect(wrapOffset(14, 15)).toBe(-1);
    expect(wrapOffset(-14, 15)).toBe(1);
  });
});

describe("getBookPose", () => {
  it("cuốn ở giữa quay thẳng, rõ và nằm trên cùng", () => {
    const pose = getBookPose(0, 15);
    expect(pose.transform).toContain("scale(1)");
    expect(pose.transform).toContain("rotateY(0deg)");
    expect(pose.opacity).toBe(1);
    expect(pose.zIndex).toBeGreaterThan(getBookPose(1, 15).zIndex);
  });

  it("trong suốt đúng chỗ khép vòng", () => {
    expect(getBookPose(7.5, 15).opacity).toBe(0);
    expect(getBookPose(-7.5, 15).opacity).toBe(0);
  });
});
