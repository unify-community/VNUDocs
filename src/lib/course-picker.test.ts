import { describe, expect, it } from "vitest";
import { getBookSpine } from "./book-spine";
import { pickCourses } from "./course-picker";
import { getCourses } from "./data/sample";

const courses = await getCourses();
const seeds = Array.from({ length: 200 }, (_, index) => index);

describe("pickCourses", () => {
  it("cùng hạt giống ra cùng kệ, khác hạt giống ra kệ khác", () => {
    expect(pickCourses(courses, 14, 7)).toEqual(pickCourses(courses, 14, 7));
    expect(pickCourses(courses, 14, 7)).not.toEqual(
      pickCourses(courses, 14, 8),
    );
  });

  it("không lặp môn, và môn nào cũng có lúc được lên kệ", () => {
    const seen = new Set<string>();
    for (const seed of seeds) {
      const slugs = pickCourses(courses, 14, seed).map(({ slug }) => slug);
      expect(new Set(slugs).size).toBe(14);
      slugs.forEach((slug) => seen.add(slug));
    }
    expect(seen.size).toBe(courses.length);
  });

  it("hai cuốn cạnh nhau không trùng màu", () => {
    for (const seed of seeds) {
      const tones = pickCourses(courses, 14, seed).map(
        ({ slug, name }) => getBookSpine(slug, name).tone,
      );
      expect(tones.some((tone, i) => i > 0 && tone === tones[i - 1])).toBe(
        false,
      );
    }
  });

  it("ít môn hơn số chỗ thì lấy hết", () => {
    expect(pickCourses(courses.slice(0, 3), 14, 1)).toHaveLength(3);
    expect(pickCourses([], 14, 1)).toEqual([]);
  });
});
