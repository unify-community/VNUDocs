import { describe, expect, it } from "vitest";
import { courses } from "./data/courses";
import {
  findSimilarCourses,
  getInitials,
  normalizeText,
  searchCourses,
} from "./search";
import type { Course } from "./types";

describe("chuẩn hóa chữ", () => {
  it("bỏ dấu, đổi đ thành d, chuyển chữ thường", () => {
    expect(normalizeText("Điện tử số")).toBe("dien tu so");
    expect(normalizeText("Kinh tế chính trị Mác – Lênin")).toBe(
      "kinh te chinh tri mac lenin",
    );
  });

  it("cho cùng kết quả với chữ có dấu dạng tổ hợp", () => {
    expect(normalizeText("Giải tích".normalize("NFD"))).toBe("giai tich");
  });

  it("lấy chữ cái đầu của tên môn", () => {
    expect(getInitials("Mạng máy tính")).toBe("mmt");
  });
});

describe("tìm môn học", () => {
  it.each([
    ["ctdl", "UET.CS1058"],
    ["cs1058", "UET.CS1058"],
    ["UET.CS1058", "UET.CS1058"],
    ["cau truc du lieu", "UET.CS1058"],
    ["gt1", "UET.MAT1050"],
    ["mmt", "UET.CN2042"],
    ["hdh", "UET.IS2100"],
    ["triet", "PHI1006"],
    ["Cấu trúc dữ liệu", "UET.CS1058"],
    ["uetcs1058", "UET.CS1058"],
  ])("%s ra %s ở vị trí đầu", (query, code) => {
    expect(searchCourses(courses, query)[0]?.code).toBe(code);
  });

  it("tìm được theo chữ cái đầu khi môn không có alias", () => {
    const codes = searchCourses(courses, "csdl").map(({ code }) => code);
    expect(codes).toContain("UET.IS2099");
  });

  it("không trả môn nào khi từ khóa trống hoặc không khớp", () => {
    expect(searchCourses(courses, "   ")).toEqual([]);
    expect(searchCourses(courses, "...")).toEqual([]);
    expect(searchCourses(courses, "khong co mon nay")).toEqual([]);
  });
});

describe("môn tương tự", () => {
  const makeCourse = (overrides: Partial<Course>): Course => ({
    slug: "uet-a",
    code: "UET.A",
    name: "Đại số",
    credits: 3,
    semesters: ["HK1"],
    school: "UET",
    aliases: [],
    ...overrides,
  });

  it("chỉ lấy môn trùng tên ở trường khác", () => {
    const current = makeCourse({});
    const sameName = makeCourse({
      slug: "hus-a",
      name: "đại số",
      school: "HUS",
    });
    const otherName = makeCourse({
      slug: "hus-b",
      name: "Giải tích",
      school: "HUS",
    });
    const sameSchool = makeCourse({ slug: "uet-b" });
    expect(
      findSimilarCourses(current, [current, sameName, otherName, sameSchool]),
    ).toEqual([sameName]);
  });
});
