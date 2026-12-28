import { describe, expect, it } from "vitest";
import {
  filterDocuments,
  getDocumentFilterOptions,
  getSearchList,
  getSearchOptions,
  parseDocumentFilters,
  rankByRelevance,
  sortDocuments,
  toDocumentSearch,
} from "./document-filters";
import type { DocumentType } from "./types";

const createDocument = (
  id: string,
  upvotes: number,
  approvedAt: string,
  type: DocumentType = "note",
  studyTerm: string | null = null,
) => ({
  id,
  upvotes,
  approvedAt,
  uploadedAt: approvedAt,
  type,
  studyTerm,
});

const documents = [
  createDocument(
    "a",
    2,
    "2026-03-03T10:00:00+07:00",
    "slide",
    "Kỳ 1, 2025-2026",
  ),
  createDocument(
    "b",
    6,
    "2026-01-01T10:00:00+07:00",
    "exam",
    "Kỳ 2, 2025-2026",
  ),
  createDocument("c", 2, "2026-10-06T10:00:00+07:00"),
  createDocument(
    "d",
    0,
    "2026-12-01T10:00:00+07:00",
    "note",
    "Kỳ 1, 2026-2027",
  ),
];
const options = getDocumentFilterOptions(documents);
const parse = (search: string) =>
  parseDocumentFilters(new URLSearchParams(search), options);
const ids = (items: { id: string }[]) => items.map(({ id }) => id).join("");

describe("getDocumentFilterOptions", () => {
  it("chỉ lấy giá trị có trong danh sách, kỳ gần nhất đứng trước", () => {
    expect(options).toEqual({
      studyTerms: ["Kỳ 1, 2026-2027", "Kỳ 2, 2025-2026", "Kỳ 1, 2025-2026"],
    });
  });
});

describe("parseDocumentFilters", () => {
  it("đọc lại đúng bộ lọc đã ghi lên URL", () => {
    const filters = {
      type: "exam",
      studyTerm: "Kỳ 2, 2025-2026",
      sort: "newest",
    } as const;
    expect(parse(toDocumentSearch(filters))).toEqual(filters);
  });

  it.each(["", "?type=video&term=9&sort=random", "?type=note"])(
    "giá trị thiếu hoặc sai thì về mặc định: %s",
    (search) => {
      expect(parse(search)).toEqual({
        type: undefined,
        studyTerm: undefined,
        sort: "upvotes",
      });
    },
  );

  it("bộ lọc mặc định không để lại gì trên URL", () => {
    expect(toDocumentSearch({ sort: "upvotes" })).toBe("");
  });
});

describe("sortDocuments", () => {
  it("nhiều upvote đứng trước, bằng nhau thì mới duyệt đứng trước", () => {
    expect(ids(sortDocuments(documents, "upvotes"))).toBe("bcad");
  });

  it("mới nhất theo ngày duyệt và không đổi mảng gốc", () => {
    expect(ids(sortDocuments(documents, "newest"))).toBe("dcab");
    expect(ids(documents)).toBe("abcd");
  });
});

describe("filterDocuments", () => {
  it("các điều kiện áp dụng cùng lúc", () => {
    expect(ids(filterDocuments(documents, {}))).toBe("abcd");
    expect(ids(filterDocuments(documents, { type: "note" }))).toBe("cd");
    expect(
      ids(
        filterDocuments(documents, {
          studyTerm: "Kỳ 1, 2026-2027",
          type: "note",
        }),
      ),
    ).toBe("d");
  });
});

describe("bộ lọc trang tìm kiếm", () => {
  const withQuery = getSearchList(true);
  const withoutQuery = getSearchList(false);
  const parseSearch = (search: string, list = withQuery) =>
    parseDocumentFilters(
      new URLSearchParams(search),
      { ...options, schools: ["UET", "HUS"] },
      list,
    );

  it("lọc được cả Ghi chú, giữ từ khóa trên URL", () => {
    const filters = {
      type: "note",
      studyTerm: "Kỳ 1, 2026-2027",
      school: "HUS",
      sort: "upvotes",
    } as const;
    const search = toDocumentSearch(filters, withQuery, "<b> 100% & C++");
    expect(new URLSearchParams(search).get("q")).toBe("<b> 100% & C++");
    expect(parseSearch(search)).toEqual(filters);
  });

  it("giá trị sai thì về mặc định", () => {
    const search = "?type=video&term=9&school=ABC&sort=random";
    expect(parseSearch(search)).toEqual({ sort: "relevance" });
    expect(parseSearch(search, withoutQuery)).toEqual({ sort: "newest" });
  });

  it("không có từ khóa thì không xếp theo độ khớp", () => {
    expect(parseSearch("?sort=relevance", withoutQuery).sort).toBe("newest");
  });

  it("lọc theo trường của môn học", () => {
    const items = (["UET", "HUS"] as const).map((school) => ({
      ...documents[0],
      id: school,
      course: { school },
    }));
    expect(filterDocuments(items, { school: "HUS" })).toEqual([items[1]]);
  });
});

describe("rankByRelevance", () => {
  const OLD = "2026-01-01T10:00:00+07:00";
  const NEW = "2026-10-01T10:00:00+07:00";
  const create = (
    id: string,
    upvotes: number,
    approvedAt: string,
    fields: { title?: string; courseSlug?: string } = {},
  ) => ({
    ...createDocument(id, upvotes, approvedAt),
    title: "Đề cương",
    courseSlug: "khac",
    ...fields,
  });
  const rank = (items: ReturnType<typeof create>[]) =>
    ids(rankByRelevance(items, "giai tich", new Set(["gt1"])));

  it("tên tài liệu, rồi môn học; bỏ tài liệu không khớp", () => {
    expect(
      rank([
        create("x", 99, NEW),
        create("c", 5, NEW, { courseSlug: "gt1" }),
        create("t", 0, OLD, { title: "Bài tập Giải tích" }),
      ]),
    ).toBe("tc");
  });

  it("cùng mức khớp thì xét upvote, rồi ngày duyệt", () => {
    const courseSlug = "gt1";
    expect(
      rank([
        create("a", 1, OLD, { courseSlug }),
        create("b", 1, NEW, { courseSlug }),
        create("c", 3, OLD, { courseSlug }),
      ]),
    ).toBe("cba");
  });
});

describe("lựa chọn ở trang tìm kiếm", () => {
  const groups = [
    {
      type: "note" as const,
      studyTerm: "2025-1",
      course: { school: "UET" as const },
      count: 2,
    },
  ];

  it("chỉ cho lọc trường khi có từ hai trường", () => {
    expect(getSearchOptions({ groups, schools: ["UET"] }).schools).toEqual([]);
    expect(
      getSearchOptions({ groups, schools: ["UET", "HUS"] }).schools,
    ).toEqual(["UET", "HUS"]);
  });
});
