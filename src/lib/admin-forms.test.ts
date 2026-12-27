import { describe, expect, it } from "vitest";
import {
  canModerateUser,
  formatRejection,
  getAccountLabel,
  getAccountState,
  getCourseErrors,
  getLockErrors,
  getRejectionErrors,
  isUrgentReason,
  needsEvidenceCheck,
  toCourse,
  toLockChange,
  type CourseDraft,
  type LockDraft,
} from "./admin-forms";
import type { Course, User } from "./types";

const now = "2027-06-20T12:00:00+07:00";
const errorsOf = (errors: object) =>
  Object.entries(errors).flatMap(([name, error]) =>
    error === undefined ? [] : [name],
  );

describe("từ chối tài liệu", () => {
  it("phải chọn lý do và nói rõ hơn", () => {
    expect(
      errorsOf(getRejectionErrors({ reason: null, details: " " })),
    ).toEqual(["reason", "details"]);
    expect(
      errorsOf(getRejectionErrors({ reason: "Sai môn", details: "Trang 2" })),
    ).toEqual([]);
  });

  it("ghép thành câu người đăng đọc", () => {
    expect(
      formatRejection({ reason: "Sai môn", details: " Trang 2 mờ. " }),
    ).toBe("Sai môn. Trang 2 mờ.");
  });
});

it("slide và đề thi cần xác nhận bằng chứng", () => {
  expect(needsEvidenceCheck("slide")).toBe(true);
  expect(needsEvidenceCheck("exam")).toBe(true);
  expect(needsEvidenceCheck("note")).toBe(false);
  expect(needsEvidenceCheck("lab")).toBe(false);
});

it("chỉ ba lý do báo cáo mở được hồ sơ khẩn cấp", () => {
  expect(isUrgentReason("confidential_exam")).toBe(true);
  expect(isUrgentReason("personal_data")).toBe(true);
  expect(isUrgentReason("malware")).toBe(true);
  expect(isUrgentReason("copyright")).toBe(false);
});

describe("xử lý tài khoản", () => {
  const draft: LockDraft = {
    level: "temporary",
    days: "14",
    reason: "Đăng lại tài liệu đã gỡ.",
    removesAvatar: false,
  };

  it.each(["6", "31", "", "7.5", "abc"])("không nhận %s ngày", (days) => {
    expect(errorsOf(getLockErrors({ ...draft, days }))).toEqual(["days"]);
  });

  it.each(["7", "14", "30"])("nhận %s ngày", (days) => {
    expect(errorsOf(getLockErrors({ ...draft, days }))).toEqual([]);
  });

  it("lý do luôn bắt buộc, kể cả khi mở khóa", () => {
    expect(
      errorsOf(getLockErrors({ ...draft, level: "none", reason: " " })),
    ).toEqual(["reason"]);
  });

  it("chỉ gỡ ảnh thì không cần chọn mức", () => {
    expect(errorsOf(getLockErrors({ ...draft, level: null }))).toEqual([
      "level",
    ]);
    expect(
      errorsOf(getLockErrors({ ...draft, level: null, removesAvatar: true })),
    ).toEqual([]);
  });

  it("tính ngày mở khóa từ hiện tại", () => {
    expect(toLockChange({ ...draft, level: "temporary" }, now)).toEqual({
      level: "temporary",
      reason: "Đăng lại tài liệu đã gỡ.",
      unlockAt: "2027-07-04T05:00:00.000Z",
    });
    expect(toLockChange({ ...draft, level: "none" }, now)).toMatchObject({
      level: null,
      unlockAt: null,
    });
  });

  it("không xử lý chính mình và quản trị viên khác", () => {
    expect(canModerateUser({ id: "a", role: "student" }, "b")).toBe(true);
    expect(canModerateUser({ id: "a", role: "student" }, "a")).toBe(false);
    expect(canModerateUser({ id: "a", role: "admin" }, "b")).toBe(false);
  });

  it("khóa tạm hết hạn thì về bình thường", () => {
    const makeUser = (unlockAt: string) =>
      ({
        role: "student",
        lock: { level: "temporary", reason: "", unlockAt },
      }) as User;
    const locked = makeUser("2027-06-30T12:00:00+07:00");
    const expired = makeUser("2027-06-19T12:00:00+07:00");
    expect(getAccountState(locked, now)).toBe("locked");
    expect(getAccountLabel(locked, now)).toBe("Khóa tới 30/06/2027");
    expect(getAccountState(expired, now)).toBe("normal");
    expect(getAccountLabel(expired, now)).toBe("Bình thường");
  });
});

describe("môn học", () => {
  const course: Course = {
    slug: "uet-mat1041",
    code: "UET.MAT1041",
    name: "Giải tích 1",
    credits: 4,
    semesters: ["HK1"],
    school: "UET",
    aliases: ["GT1"],
  };
  const draft = {
    code: "uet.mat1041 ",
    name: "Môn thử",
    aliases: "MT, mt2, MT, ",
    credits: "3",
    school: "UET",
  } satisfies CourseDraft;

  it("chặn mã trùng trong cùng trường, không phân biệt hoa thường", () => {
    expect(getCourseErrors(draft, [course], null).code).toContain(
      "Giải tích 1",
    );
    expect(
      getCourseErrors({ ...draft, school: "HUS" }, [course], null),
    ).toEqual({});
  });

  it("sửa chính môn đó thì không báo trùng", () => {
    expect(getCourseErrors(draft, [course], course.slug)).toEqual({});
  });

  it("báo ô còn thiếu hoặc sai", () => {
    expect(
      Object.keys(
        getCourseErrors(
          { code: "toán 1", name: "", aliases: "", credits: "0", school: null },
          [],
          null,
        ),
      ),
    ).toEqual(["code", "name", "credits", "school"]);
  });

  it("đổi mã không đổi slug và học kỳ", () => {
    expect(
      toCourse({ ...draft, code: "UET.MAT9999" }, [course], course),
    ).toEqual({
      slug: "uet-mat1041",
      code: "UET.MAT9999",
      name: "Môn thử",
      credits: 3,
      semesters: ["HK1"],
      school: "UET",
      aliases: ["MT", "mt2"],
    });
  });

  it("môn mới lấy slug từ mã, trùng slug thì thêm tên trường", () => {
    expect(toCourse({ ...draft, code: "UET.MAT1" }, [course], null).slug).toBe(
      "uet-mat1",
    );
    expect(toCourse({ ...draft, school: "HUS" }, [course], null).slug).toBe(
      "uet-mat1041-hus",
    );
  });
});
