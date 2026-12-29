import { it, expect } from "vitest";
import {
  comparisonTermLabel,
  matchingDocuments,
  type Candidate,
} from "./comparison";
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

const current = { ...source, studyTerm: "Kỳ 2, 2025-2026" };
const mixed: Candidate[] = [
  { ...source, id: "legacy", studyTerm: "2025-2026", status: "published" },
  { ...source, id: "different", studyTerm: "Kỳ 1, 2025-2026" },
  { ...source, id: "next", studyTerm: "2026-2027" },
  { ...source, id: "unknown", studyTerm: null },
  { ...current, id: "exact" },
  { ...current, id: "normalized", studyTerm: "Kỳ 2, 2025 – 2026" },
];

it("ưu tiên đúng kỳ, chỉ bổ sung bài chưa rõ kỳ của cùng năm", () => {
  expect(matchingDocuments(current, mixed, true).map((row) => row.id)).toEqual([
    "exact",
    "normalized",
    "legacy",
  ]);
  expect(matchingDocuments(current, mixed, false)).toEqual(mixed);
});

it("đối chiếu theo năm nếu chính bài đang duyệt chỉ ghi năm", () => {
  expect(matchingDocuments(mixed[0], mixed, true).map((row) => row.id)).toEqual(
    ["different", "exact", "normalized"],
  );
});

it("phân biệt bài chỉ có năm với bài thiếu toàn bộ kỳ học", () => {
  expect(comparisonTermLabel("2025-2026")).toBe("2025-2026 · Chưa rõ học kỳ");
  expect(comparisonTermLabel(current.studyTerm)).toBe(current.studyTerm);
  expect(comparisonTermLabel(null)).toBe("Chưa ghi kỳ");
});
