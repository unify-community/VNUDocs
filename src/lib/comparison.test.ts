import { it, expect } from "vitest";
import { matchingDocuments, type Candidate } from "./comparison";
const source: Candidate = {
  id: "self",
  title: "A",
  type: "exam",
  courseSlug: "hus-mat1092",
  format: "pdf",
  status: "pending",
  studyTerm: "Kỳ 2",
  uploadedAt: "2026-01-01T00:00:00Z",
};
const rows: Candidate[] = [
  source,
  { ...source, id: "public", status: "published" },
  { ...source, id: "other" },
  { ...source, id: "hidden", status: "hidden" },
  { ...source, id: "other-school", courseSlug: "uet-mat1092" },
  { ...source, id: "slide", type: "slide" },
  { ...source, id: "term", studyTerm: "Kỳ 1" },
];
it("lọc đúng môn, trường, loại và kỳ, loại bản đang duyệt", () => {
  expect(matchingDocuments(source, rows, true).map((d) => d.id)).toEqual([
    "public",
    "other",
  ]);
});
it("xem mọi kỳ khi bỏ lọc hoặc thiếu kỳ", () => {
  expect(matchingDocuments(source, rows, false)).toHaveLength(3);
  expect(
    matchingDocuments({ ...source, studyTerm: null }, rows, true),
  ).toHaveLength(3);
});
