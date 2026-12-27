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
  ])("môn %s dùng hình %s", (courseName, expected) => {
    expect(getDocumentIllustration(courseName, "exam")).toBe(expected);
  });

  it("môn không có hình riêng thì theo loại tài liệu", () => {
    for (const type of ["exam", "slide", "lab", "note"] as const) {
      expect(getDocumentIllustration("Triết học Mác – Lênin", type)).toBe(type);
    }
  });

  it("không nhầm môn chỉ gần giống tên", () => {
    expect(getDocumentIllustration("Kỹ thuật hệ thống dữ liệu", "lab")).toBe(
      "lab",
    );
  });
});
