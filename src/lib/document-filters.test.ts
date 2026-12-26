import { describe, expect, it } from "vitest";
import {
  filterDocuments,
  getDocumentFilterOptions,
  parseDocumentFilters,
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
