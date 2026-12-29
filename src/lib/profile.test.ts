import { describe, expect, it } from "vitest";
import {
  changeSchool,
  getConsentErrors,
  getNicknameError,
  getProfileErrors,
  hasStudentId,
  toProfile,
  type ProfileDraft,
} from "./profile";

const draft: ProfileDraft = {
  school: "UET",
  faculty: " Khoa Công nghệ thông tin ",
  cohort: "K68",
  nickname: " sinhvien.mau_01 ",
  showOnLeaderboard: false,
};

describe("getNicknameError", () => {
  it.each([
    "abc",
    "sinhvien.mau_01",
    "Bình",
    "a".repeat(24),
    "21020001",
    "badminton",
    "Đăng.K70",
  ])("nhận %s", (nickname) => {
    expect(getNicknameError(nickname)).toBeUndefined();
  });

  it("tính chữ có dấu tổ hợp là một ký tự", () => {
    expect(getNicknameError("ế".normalize("NFD").repeat(24))).toBeUndefined();
  });

  it.each([
    "",
    "   ",
    "ab",
    "a".repeat(25),
    "hai chữ",
    "a-b-c",
    "ten@vnu",
    "abc!",
    "аdmin", // chữ "а" Kirin
    "admin",
    "Admin.K70",
    "a_d_m_i_n",
    "quản.trị.viên",
    "VNUDocs_hotro",
  ])("báo lỗi với %j", (nickname) => {
    expect(getNicknameError(nickname)).toBeTypeOf("string");
  });
});

describe("hasStudentId", () => {
  it.each(["21020001", "sv21020001", "binh.21020001_uet"])(
    "nhận ra mã sinh viên trong %s",
    (nickname) => {
      expect(hasStudentId(nickname)).toBe(true);
    },
  );

  it.each(["binh2005", "1234567", "123456789", "2102.0001"])(
    "không cảnh báo %s",
    (nickname) => {
      expect(hasStudentId(nickname)).toBe(false);
    },
  );
});

describe("getProfileErrors", () => {
  it("không có lỗi khi đã điền đủ", () => {
    expect(Object.values(getProfileErrors(draft)).filter(Boolean)).toEqual([]);
  });

  it("báo từng ô còn thiếu", () => {
    const errors = getProfileErrors({
      school: null,
      faculty: " ",
      cohort: "",
      nickname: "",
      showOnLeaderboard: false,
    });
    expect(Object.keys(errors)).toEqual([
      "school",
      "faculty",
      "cohort",
      "nickname",
    ]);
    expect(Object.values(errors).every(Boolean)).toBe(true);
  });
});

describe("khoa theo trường", () => {
  it("đổi trường thì bỏ khoa cũ, chọn lại đúng trường đó thì giữ", () => {
    expect(changeSchool(draft, "HUS").faculty).toBe("");
    expect(changeSchool(draft, "UET")).toBe(draft);
  });

  it("chỉ nhận khoa trong danh sách, đơn vị khác thì tự ghi", () => {
    const errorOf = (changes: Partial<ProfileDraft>) =>
      getProfileErrors({ ...draft, ...changes }).faculty;
    expect(errorOf({ school: "HUS" })).toBeTypeOf("string");
    expect(errorOf({ faculty: "CNTT" })).toBeTypeOf("string");
    expect(errorOf({ school: "OTHER", faculty: "CNTT" })).toBeUndefined();
  });
});

describe("getConsentErrors", () => {
  it("xét riêng từng ô đồng ý", () => {
    const errors = getConsentErrors({ terms: true, privacy: false });
    expect(errors.terms).toBeUndefined();
    expect(errors.privacy).toBeTypeOf("string");
  });
});

describe("toProfile", () => {
  it("bỏ khoảng trắng thừa", () => {
    expect(toProfile(draft)).toEqual({
      school: "UET",
      faculty: "Khoa Công nghệ thông tin",
      cohort: "K68",
      nickname: "sinhvien.mau_01",
      showOnLeaderboard: false,
    });
  });

  it("trả null khi còn lỗi", () => {
    expect(toProfile({ ...draft, school: null })).toBeNull();
    expect(toProfile({ ...draft, nickname: "a" })).toBeNull();
  });
});
