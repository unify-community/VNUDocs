import { describe, expect, it } from "vitest";
import type { Semester } from "../types";
import { courses } from "./courses";

describe("danh sách môn học", () => {
  it("có đúng 60 môn của UET, tổng 185 tín chỉ", () => {
    expect(courses).toHaveLength(60);
    expect(courses.every((course) => course.school === "UET")).toBe(true);
    expect(courses.reduce((sum, course) => sum + course.credits, 0)).toBe(185);
  });

  it("không trùng mã, không trùng slug", () => {
    expect(new Set(courses.map(({ code }) => code)).size).toBe(60);
    expect(new Set(courses.map(({ slug }) => slug)).size).toBe(60);
  });

  it("tạo slug từ mã môn", () => {
    const slugs = courses.map(({ slug }) => slug);
    expect(slugs).toContain("uet-cs1058");
    expect(slugs).toContain("phi1006");
    expect(slugs.every((slug) => /^[a-z0-9-]+$/.test(slug))).toBe(true);
  });

  it.each<[Semester, number]>([
    ["HK1", 9],
    ["HK2", 14],
    ["HK3", 19],
    ["HK4", 37],
  ])("%s có %i môn", (semester, count) => {
    const matched = courses.filter(({ semesters }) =>
      semesters.includes(semester),
    );
    expect(matched).toHaveLength(count);
  });
});
