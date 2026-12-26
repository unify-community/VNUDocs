import { describe, expect, it } from "vitest";
import {
  filterCourses,
  groupCourses,
  parseCourseFilters,
  toCourseSearch,
} from "./course-filters";
import { courses } from "./data/courses";

const parse = (search: string) =>
  parseCourseFilters(new URLSearchParams(search), ["UET"]);

describe("parseCourseFilters", () => {
  it("đọc từ khóa, học kỳ và trường", () => {
    expect(parse("?q=giải tích&hk=HK2&school=UET")).toEqual({
      query: "giải tích",
      semester: "HK2",
      school: "UET",
    });
    expect(parse("?hk=hk3").semester).toBe("HK3");
  });

  it.each(["", "?hk=9", "?hk=HK9", "?hk=", "?school=HUS", "?school=abc"])(
    "giá trị thiếu hoặc sai coi như không lọc: %s",
    (search) => {
      expect(parse(search)).toEqual({
        query: "",
        semester: undefined,
        school: undefined,
      });
    },
  );
});

describe("toCourseSearch", () => {
  it("bỏ phần trống và đọc lại ra đúng bộ lọc", () => {
    expect(toCourseSearch({ query: "  " })).toBe("");
    expect(toCourseSearch({ semester: "HK1" })).toBe("?hk=HK1");
    const filters = {
      query: "c++ & đại số",
      semester: "HK4",
      school: "UET",
    } as const;
    expect(parse(toCourseSearch(filters))).toEqual(filters);
  });
});

describe("filterCourses", () => {
  it("lọc theo tên, mã, tên tắt và học kỳ", () => {
    const codes = (query: string) =>
      filterCourses(courses, { query }).map(({ code }) => code);
    expect(codes("cấu trúc dữ liệu")).toContain("UET.CS1058");
    expect(codes("cs1058")).toEqual(["UET.CS1058"]);
    expect(codes("CTDL")).toContain("UET.CS1058");
    expect(
      filterCourses(courses, { query: "CTDL", semester: "HK1" }),
    ).not.toContainEqual(expect.objectContaining({ code: "UET.CS1058" }));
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
