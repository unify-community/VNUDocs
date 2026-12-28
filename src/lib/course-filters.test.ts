import { describe, expect, it } from "vitest";
import {
  filterCourses,
  getCourseSchool,
  getSchoolShelves,
  getStudyYears,
  groupCourses,
  mergeCommonCourses,
  parseCourseFilters,
  toCourseSearch,
} from "./course-filters";
import { courses } from "./data/courses";
import { schoolCourses } from "./data/school-courses";

const parse = (search: string) =>
  parseCourseFilters(new URLSearchParams(search), ["UET"]);

describe("parseCourseFilters", () => {
  it("đọc từ khóa, năm và trường", () => {
    expect(parse("?q=giải tích&nam=2&school=UET")).toEqual({
      query: "giải tích",
      year: "2",
      school: "UET",
    });
  });

  it.each(["", "?nam=9", "?nam=", "?hk=HK2", "?school=HUS", "?school=abc"])(
    "giá trị thiếu hoặc sai coi như không lọc: %s",
    (search) => {
      expect(parse(search)).toEqual({
        query: "",
        year: undefined,
        school: undefined,
      });
    },
  );
});

describe("toCourseSearch", () => {
  it("bỏ phần trống và đọc lại ra đúng bộ lọc", () => {
    expect(toCourseSearch({ query: "  " })).toBe("");
    expect(toCourseSearch({ year: "1" })).toBe("?nam=1");
    const filters = {
      query: "c++ & đại số",
      year: "2",
      school: "UET",
    } as const;
    expect(parse(toCourseSearch(filters))).toEqual(filters);
  });
});

describe("filterCourses", () => {
  it("lọc theo tên, mã, tên tắt và năm", () => {
    const codes = (query: string) =>
      filterCourses(courses, { query }).map(({ code }) => code);
    expect(codes("cấu trúc dữ liệu")).toContain("UET.CS1058");
    expect(codes("cs1058")).toEqual(["UET.CS1058"]);
    expect(codes("CTDL")).toContain("UET.CS1058");
    expect(
      filterCourses(courses, { query: "GT2", year: "2" }),
    ).not.toContainEqual(expect.objectContaining({ code: "UET.MAT1051" }));
  });

  it("học kỳ 1, 2 là năm 1; học kỳ 3, 4 là năm 2", () => {
    expect(getStudyYears({ semesters: ["HK1", "HK2"] })).toEqual(["1"]);
    expect(getStudyYears({ semesters: ["HK3", "HK4"] })).toEqual(["2"]);
    expect(getStudyYears({ semesters: ["HK2", "HK3", "HK4"] })).toEqual([
      "1",
      "2",
    ]);
  });
});

describe("groupCourses", () => {
  it("xếp theo số tài liệu rồi theo mã, phần còn lại theo mã", () => {
    const { documented, pending } = groupCourses(courses.toReversed(), {
      "uet-cs1058": 2,
      "uet-mat1051": 5,
      "uet-ai2010": 2,
    });
    expect(documented.map(({ course }) => course.code)).toEqual([
      "UET.MAT1051",
      "UET.AI2010",
      "UET.CS1058",
    ]);
    expect(documented[0]?.documentCount).toBe(5);
    expect(pending).toHaveLength(courses.length - 3);
    const codes = pending.map(({ code }) => code);
    expect(codes).toEqual(codes.toSorted((a, b) => a.localeCompare(b, "en")));
  });
});

describe("môn chung ĐHQGHN", () => {
  const all = [...courses, ...schoolCourses];
  const find = (slug: string) => all.filter((course) => course.slug === slug);

  it("ghi VNU cho môn chung, ghi mã trường cho môn riêng và môn liên trường", () => {
    expect(find("phi1006").map(getCourseSchool)).toEqual(["VNU"]);
    expect(find("uet-cs1058").map(getCourseSchool)).toEqual(["UET"]);
    expect(find("flf1107").map(getCourseSchool)).toEqual(["UET"]);
  });

  it("gộp môn chung còn một dòng, ưu tiên dòng của ĐHQGHN", () => {
    const merged = mergeCommonCourses(all).filter(
      ({ code }) => code === "PHI1006",
    );
    expect(merged.map(({ slug }) => slug)).toEqual(["vnu-phi1006"]);
    expect(mergeCommonCourses(courses)).toEqual(courses);
  });

  it("lọc VNU ra môn chung, lọc một trường gồm cả môn chung trường đó học", () => {
    const codes = (school: "VNU" | "HUS") =>
      mergeCommonCourses(filterCourses(all, { school })).map(
        ({ code }) => code,
      );
    expect(codes("VNU")).toHaveLength(6);
    expect(codes("HUS")).toContain("PHI1006");
    expect(codes("HUS")).not.toContain("UET.CS1058");
  });

  it("đếm môn của từng trường, môn chung đứng đầu, bỏ trường chưa có môn", () => {
    const shelves = getSchoolShelves(all);
    expect(shelves[0]).toEqual({ school: "VNU", courseCount: 6 });
    expect(shelves[1]).toEqual({ school: "UET", courseCount: 60 });
    expect(shelves.map(({ school }) => school)).not.toContain("OTHER");
  });
});
