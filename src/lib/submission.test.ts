import { describe, expect, it } from "vitest";
import {
  getSubmissionErrors,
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
const files = { hasFile: true, hasEvidence: false };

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
    const errors = getSubmissionErrors(empty, {
      hasFile: false,
      hasEvidence: false,
    });
    expect(Object.keys(errors)).toEqual([
      "file",
      "title",
      "type",
      "course",
      "hasRights",
      "followsRules",
    ]);
  });

  it.each(["exam", "slide"] as const)("bắt buộc bằng chứng với %s", (type) => {
    expect(
      getSubmissionErrors({ ...draft, type }, files).evidence,
    ).toBeDefined();
    expect(
      getSubmissionErrors({ ...draft, type }, { ...files, hasEvidence: true }),
    ).toEqual({});
  });

  it("chặn tên quá dài", () => {
    const title = "a".repeat(TITLE_MAX + 1);
    expect(getSubmissionErrors({ ...draft, title }, files).title).toContain(
      String(TITLE_MAX + 1),
    );
  });
});
