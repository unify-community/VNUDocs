import { describe, expect, it } from "vitest";
import {
  getDocumentIllustration,
  type IllustrationName,
} from "./document-illustration";

describe("getDocumentIllustration", () => {
  it.each<[string, IllustrationName]>([
    ["Cơ sở dữ liệu", "database"],
    ["Mạng máy tính", "network"],
    ["Giải tích 1", "calculus"],
    ["Giải tích 2", "calculus"],
    ["Cấu trúc dữ liệu và giải thuật", "tree"],
    ["Trí tuệ nhân tạo", "ai"],
    ["Học máy", "ai"],
    ["Xác suất thống kê", "statistics"],
    ["Triết học Mác – Lênin", "philosophy"],
    ["Tư tưởng Hồ Chí Minh", "philosophy"],
    ["Tiếng Anh B1", "language"],
    ["Vật lý đại cương 1", "physics"],
    ["Nguyên lý hệ điều hành", "operating-system"],
    ["Kiến trúc máy tính", "operating-system"],
    ["Cơ học kỹ thuật", "mechanics"],
    ["Điện tử tương tự", "electronics"],
    ["Nhập môn vật lý bán dẫn và linh kiện", "electronics"],
  ])("môn %s dùng hình %s", (courseName, expected) => {
    expect(getDocumentIllustration(courseName, "exam")).toBe(expected);
  });

  it("môn không có hình riêng thì theo loại tài liệu", () => {
    for (const type of ["exam", "slide", "lab", "note"] as const) {
      expect(getDocumentIllustration("Tin học cơ sở", type)).toBe(type);
    }
  });

  it("không nhầm môn chỉ gần giống tên", () => {
    expect(getDocumentIllustration("Kỹ thuật hệ thống dữ liệu", "lab")).toBe(
      "lab",
    );
    expect(getDocumentIllustration("Lý thuyết biểu diễn", "note")).toBe("note");
    expect(getDocumentIllustration("Tin học máy tính", "exam")).toBe("exam");
  });
});
