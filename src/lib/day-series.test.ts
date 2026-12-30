import { expect, it } from "vitest";
import { formatDay, getLastDays, toVietnamDay } from "./day-series";

it("chuyển ngày lúc nửa đêm ở Việt Nam, không phải nửa đêm UTC", () => {
  expect(toVietnamDay(Date.parse("2026-12-30T16:59:59Z"))).toBe("2026-12-30");
  expect(toVietnamDay(Date.parse("2026-12-30T17:00:00Z"))).toBe("2026-12-31");
});

it("liệt kê đủ ngày, qua cả năm mới", () => {
  expect(getLastDays(3, "2027-01-01T05:00:00Z")).toEqual([
    "2026-12-30",
    "2026-12-31",
    "2027-01-01",
  ]);
  expect(formatDay("2026-12-30")).toBe("30/12");
});
