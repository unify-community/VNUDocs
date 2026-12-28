import { describe, expect, it } from "vitest";
import { getFaculties, isFacultyOf, schoolsWithFaculties } from "./faculties";
import { schools } from "./labels";

describe("khoa theo trường", () => {
  it("mọi trường đều có danh sách, trừ nguồn chung và đơn vị khác", () => {
    expect(schoolsWithFaculties).toEqual(
      schools.filter((school) => school !== "VNU" && school !== "OTHER"),
    );
  });

  it("không có khoa trùng trong một trường, tên vừa giới hạn máy chủ", () => {
    for (const school of schoolsWithFaculties) {
      const faculties = getFaculties(school) ?? [];
      expect(new Set(faculties).size).toBe(faculties.length);
      expect(faculties.every(({ length }) => length <= 100)).toBe(true);
    }
  });

  it("chỉ nhận khoa của đúng trường đó, đơn vị khác thì tự ghi", () => {
    expect(isFacultyOf("UET", "Khoa Công nghệ thông tin")).toBe(true);
    expect(isFacultyOf("HUS", "Khoa Công nghệ thông tin")).toBe(false);
    expect(isFacultyOf("UET", "CNTT")).toBe(false);
    expect(isFacultyOf("OTHER", "Khoa của tôi")).toBe(true);
    expect(isFacultyOf("OTHER", " ")).toBe(false);
  });
});
