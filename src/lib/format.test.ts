import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatDateTime,
  formatFileSize,
  joinWithOr,
  stripSamplePrefix,
} from "./format";

describe("format", () => {
  it("ngày theo giờ Việt Nam", () => {
    expect(formatDate("2026-06-04T10:30:00+07:00")).toBe("04/06/2026");
    expect(formatDate("2026-06-03T18:00:00Z")).toBe("04/06/2026");
  });

  it("ngày giờ theo giờ Việt Nam", () => {
    expect(formatDateTime("2026-06-03T18:05:00Z")).toBe("04/06/2026, 01:05");
  });

  it("dung lượng tệp theo KB rồi MB", () => {
    expect(formatFileSize(14336)).toBe("14 KB");
    expect(formatFileSize(200)).toBe("1 KB");
    expect(formatFileSize(2150400)).toBe("2,1 MB");
    expect(formatFileSize(1024 * 1024 - 1)).toBe("1 MB");
    expect(formatFileSize(20 * 1024 * 1024)).toBe("20 MB");
    expect(formatFileSize(9e9)).toBe("8,4 GB");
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
