import { describe, expect, it } from "vitest";
import { buildWeeks, getAxisMax, STATS_WEEKS } from "./admin-stats";

describe("buildWeeks", () => {
  const now = "2026-12-29T03:00:00.000Z";

  it("tuần bắt đầu từ thứ hai theo giờ Việt Nam", () => {
    const weeks = buildWeeks(
      {
        // 0 giờ thứ hai 28/12 và 23 giờ 59 chủ nhật 27/12 ở Việt Nam.
        published: ["2026-12-27T17:00:00.000Z", "2026-12-27T16:59:00.000Z"],
        submitted: ["2026-12-27T17:00:00.000Z"],
        members: [],
      },
      now,
    );
    expect(weeks).toHaveLength(STATS_WEEKS);
    expect(weeks.at(-1)).toEqual({
      start: "2026-12-28",
      total: 2,
      submitted: 1,
      members: 0,
    });
    expect(weeks.at(-2)).toMatchObject({ start: "2026-12-21", total: 1 });
    expect(weeks[0].start).toBe("2026-10-12");
  });

  it("tổng tính cả tài liệu duyệt trước khung thời gian", () => {
    const old = ["2025-01-01T00:00:00.000Z"];
    const weeks = buildWeeks(
      { published: old, submitted: old, members: old },
      now,
    );
    expect(weeks.every(({ total }) => total === 1)).toBe(true);
    expect(weeks.every(({ submitted }) => submitted === 0)).toBe(true);
  });
});

it.each([
  [[], 2],
  [[0, 0], 2],
  [[1], 2],
  [[3], 4],
  [[10], 10],
  [[11], 12],
  [[17], 20],
  [[107], 120],
  [[22], 30],
  [[755], 800],
  [[801], 1000],
])("mốc trục của %j là %i", (values, expected) => {
  expect(getAxisMax(values)).toBe(expected);
});
