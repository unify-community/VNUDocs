import { describe, expect, it } from "vitest";
import { formatDate, joinWithOr, stripSamplePrefix } from "./format";

describe("format", () => {
  it("ngày theo giờ Việt Nam", () => {
    expect(formatDate("2026-06-04T10:30:00+07:00")).toBe("04/06/2026");
    expect(formatDate("2026-06-03T18:00:00Z")).toBe("04/06/2026");
  });

  it("nối danh sách bằng chữ hoặc", () => {
    expect(joinWithOr([])).toBe("");
    expect(joinWithOr(["năm 1"])).toBe("năm 1");
    expect(joinWithOr(["năm 2", "năm 3", "năm 4"])).toBe(
      "năm 2, năm 3 hoặc năm 4",
    );
  });

  it("chỉ bỏ tiền tố ở đầu tên", () => {
    expect(stripSamplePrefix("[Mẫu] Đề cuối kỳ")).toBe("Đề cuối kỳ");
    expect(stripSamplePrefix("Đề [Mẫu] cuối kỳ")).toBe("Đề [Mẫu] cuối kỳ");
  });
});
