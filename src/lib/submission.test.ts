import { describe, expect, it } from "vitest";
import {
  getSubmissionErrors,
  suggestedTitle,
  TITLE_MAX,
  type SubmissionDraft,
} from "./submission";

const draft: SubmissionDraft = {
  title: "Tóm tắt chương 1",
  type: "note",
  courseSlug: "uet-cs1058",
  studyTerm: null,
  hasRights: true,
  followsRules: true,
};
const files = { hasFile: true };

describe("getSubmissionErrors", () => {
  it("không có lỗi khi đủ, kỳ học để trống được", () => {
    expect(getSubmissionErrors(draft, files)).toEqual({});
  });

  it("báo riêng từng ô còn thiếu", () => {
    const empty: SubmissionDraft = {
      title: "  ",
      type: null,
      courseSlug: null,
      studyTerm: null,
      hasRights: false,
      followsRules: false,
    };
    const errors = getSubmissionErrors(empty, { hasFile: false });
    expect(Object.keys(errors)).toEqual([
      "file",
      "title",
      "type",
      "course",
      "hasRights",
      "followsRules",
    ]);
  });

  it.each(["exam", "slide"] as const)("nhận %s như loại khác", (type) => {
    expect(getSubmissionErrors({ ...draft, type }, files)).toEqual({});
  });

  it("chặn tên quá dài", () => {
    const title = "a".repeat(TITLE_MAX + 1);
    expect(getSubmissionErrors({ ...draft, title }, files).title).toContain(
      String(TITLE_MAX + 1),
    );
  });
});

it("điền tên theo môn, loại và kỳ nếu có", () => {
  expect(suggestedTitle("exam", "Giải tích 1", "Kỳ 2, 2020-2021")).toBe(
    "Đề thi Giải tích 1 – Kỳ 2, 2020-2021",
  );
  expect(suggestedTitle("note", "Toán", null)).toBe("Ghi chú Toán");
  expect(suggestedTitle(null, "Toán", null)).toBe("");
  expect(suggestedTitle("slide", undefined, null)).toBe("");
  expect(suggestedTitle("lab", "A".repeat(180), "HK1")).toHaveLength(TITLE_MAX);
});
