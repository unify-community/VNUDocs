import { describe, expect, it } from "vitest";
import { getSearchHeading } from "./search-heading";

const base = {
  query: "",
  filters: {},
  courseCount: 0,
  documentCount: 22,
  hasDocuments: true,
};

describe("getSearchHeading", () => {
  it("không từ khóa thì tiêu đề theo bộ lọc", () => {
    expect(getSearchHeading(base)).toEqual({
      title: "Tất cả tài liệu",
      summary: "22 tài liệu",
    });
    expect(
      getSearchHeading({
        ...base,
        filters: { type: "note" },
        documentCount: 11,
      }),
    ).toEqual({ title: "Ghi chú", summary: "11 tài liệu" });
    const studyTerm = "Kỳ 1, 2025-2026";
    expect(getSearchHeading({ ...base, filters: { studyTerm } }).title).toBe(
      "Tài liệu kỳ 1, 2025-2026",
    );
    expect(
      getSearchHeading({
        ...base,
        filters: { type: "exam", studyTerm, school: "HUS" },
      }).title,
    ).toBe("Đề thi kỳ 1, 2025-2026 của HUS");
  });

  it("có từ khóa thì đếm theo danh sách đã lọc", () => {
    const search = { ...base, query: "ctdl", courseCount: 1 };
    expect(getSearchHeading({ ...search, documentCount: 2 })).toEqual({
      title: "Kết quả cho “ctdl”",
      summary: "1 môn học và 2 tài liệu",
    });
    expect(getSearchHeading({ ...search, documentCount: 0 }).summary).toBe(
      "1 môn học và 0 tài liệu",
    );
  });

  it("không nhắc phần không có kết quả", () => {
    const search = { ...base, query: "mẫu" };
    expect(getSearchHeading(search).summary).toBe("22 tài liệu");
    const none = { ...search, documentCount: 0, hasDocuments: false };
    expect(getSearchHeading({ ...none, courseCount: 1 }).summary).toBe(
      "1 môn học",
    );
    expect(getSearchHeading(none)).toEqual({
      title: "Không tìm thấy gì cho “mẫu”",
    });
  });
});
