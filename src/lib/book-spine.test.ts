import { describe, expect, it } from "vitest";
import { getBookSpine } from "./book-spine";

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
});
