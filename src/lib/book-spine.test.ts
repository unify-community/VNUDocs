import { describe, expect, it } from "vitest";
import { getBookSpine } from "./book-spine";
import { getCourseShelf } from "./data";
import type { Semester } from "./types";

describe("getBookSpine", () => {
  it("cùng một môn luôn ra cùng một gáy", () => {
    const name = "Giải tích 1";
    expect(getBookSpine("uet-mat1050", name)).toEqual(
      getBookSpine("uet-mat1050", name),
    );
  });

  it("tên dài hơn thì gáy rộng hơn", () => {
    expect(getBookSpine("a", "Học máy").width).toBe("narrow");
    expect(getBookSpine("a", "Nhà nước và pháp luật đại cương").width).toBe(
      "wide",
    );
    expect(
      getBookSpine("a", "Nhập môn công nghệ số và ứng dụng trí tuệ nhân tạo")
        .width,
    ).toBe("wide");
  });

  it.each<Semester>(["HK1", "HK2", "HK3", "HK4"])(
    "kệ %s không có hai cuốn cạnh nhau cùng màu",
    async (semester) => {
      const { courses } = await getCourseShelf(semester, 14);
      const tones = courses.map(
        ({ slug, name }) => getBookSpine(slug, name).tone,
      );
      expect(tones.some((tone, i) => i > 0 && tone === tones[i - 1])).toBe(
        false,
      );
    },
  );
});
