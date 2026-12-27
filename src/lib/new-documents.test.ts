import { describe, expect, it } from "vitest";
import {
  chunk,
  getLatestPerCourse,
  getSheetDrop,
  getSheetTilt,
  groupByApprovedMonth,
} from "./new-documents";
import type { DocumentStatus } from "./types";

const createDocument = (
  id: string,
  approvedAt: string | null,
  status: DocumentStatus = "published",
) => ({ id, approvedAt, status, uploadedAt: "2026-01-01T00:00:00+07:00" });

const toIds = (documents: Parameters<typeof groupByApprovedMonth>[0]) =>
  groupByApprovedMonth(documents).map(({ key, documents: items }) => [
    key,
    items.map(({ id }) => id),
  ]);

describe("groupByApprovedMonth", () => {
  it("xét ranh giới tháng theo giờ Việt Nam", () => {
    expect(
      toIds([
        createDocument("cuoi-thang-4", "2027-04-30T16:59:59Z"),
        createDocument("dau-thang-5", "2027-04-30T17:00:00Z"),
      ]),
    ).toEqual([
      ["2027-05", ["dau-thang-5"]],
      ["2027-04", ["cuoi-thang-4"]],
    ]);
  });

  it("xét ranh giới năm theo giờ Việt Nam", () => {
    expect(
      groupByApprovedMonth([
        createDocument("cu", "2026-12-31T16:59:59Z"),
        createDocument("moi", "2026-12-31T17:00:00Z"),
      ]).map(({ label }) => label),
    ).toEqual(["1/2027", "12/2026"]);
  });

  it("xếp tháng và tài liệu mới nhất trước, bỏ qua tháng trống", () => {
    expect(
      toIds([
        createDocument("a", "2026-11-02T08:00:00+07:00"),
        createDocument("b", "2027-02-01T08:00:00+07:00"),
        createDocument("c", "2027-02-20T08:00:00+07:00"),
      ]),
    ).toEqual([
      ["2027-02", ["c", "b"]],
      ["2026-11", ["a"]],
    ]);
  });

  it("chỉ lấy tài liệu published", () => {
    const approvedAt = "2027-02-01T08:00:00+07:00";
    expect(
      groupByApprovedMonth([
        createDocument("an", approvedAt, "hidden"),
        createDocument("go", approvedAt, "removed"),
        createDocument("cho", null, "pending"),
      ]),
    ).toEqual([]);
  });
});

describe("getLatestPerCourse", () => {
  const newestFirst = [
    { id: "a2", courseSlug: "a" },
    { id: "b1", courseSlug: "b" },
    { id: "a1", courseSlug: "a" },
    { id: "c1", courseSlug: "c" },
  ];

  it("mỗi môn chỉ lấy tài liệu mới nhất", () => {
    expect(getLatestPerCourse(newestFirst, 4).map(({ id }) => id)).toEqual([
      "a2",
      "b1",
      "c1",
    ]);
  });

  it("dừng ở số môn cho phép", () => {
    expect(getLatestPerCourse(newestFirst, 2).map(({ id }) => id)).toEqual([
      "a2",
      "b1",
    ]);
  });
});

describe("chia dây", () => {
  it("dây cuối giữ các tờ còn lẻ", () => {
    expect(chunk([1, 2, 3, 4, 5], 4)).toEqual([[1, 2, 3, 4], [5]]);
    expect(chunk([], 4)).toEqual([]);
  });

  it("các tờ hạ xuống cân hai bên, kể cả khi thiếu tờ", () => {
    for (const count of [1, 2, 3, 4]) {
      const drops = Array.from({ length: count }, (_, index) =>
        getSheetDrop(index, count, 4),
      );
      expect(drops).toEqual(drops.toReversed());
      expect(Math.min(...drops)).toBeGreaterThan(0);
    }
  });

  it("độ nghiêng cố định theo vị trí", () => {
    expect(getSheetTilt(0, 0)).toBe(getSheetTilt(0, 4));
    expect(getSheetTilt(0, 0)).not.toBe(getSheetTilt(0, 1));
  });
});
