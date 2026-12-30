import { describe, expect, it } from "vitest";
import type { SecurityReport } from "./security";
import {
  countKinds,
  foldDays,
  getChange,
  getDailyCounts,
  getHourSlots,
  getSecurityAlerts,
} from "./security-summary";

const report: SecurityReport = {
  generatedAt: "2026-12-30T05:00:00.000Z",
  days: 7,
  since: "2026-12-01T00:00:00.000Z",
  events: [
    { day: "2026-12-30", kind: "rate_limit", count: 4 },
    { day: "2026-12-28", kind: "rate_limit", count: 2 },
    { day: "2026-12-30", kind: "admin_denied", count: 1 },
  ],
  previous: [{ kind: "rate_limit", count: 10 }],
  hours: [
    { weekday: 1, hour: 0, count: 1 },
    { weekday: 2, hour: 2, count: 2 },
    { weekday: 7, hour: 23, count: 5 },
  ],
  actions: [],
  callers: [],
  recent: [],
  activity: [],
  downloaders: [],
  sanctions: [],
  admins: [],
  adminActions: [],
  accounts: {
    total: 0,
    ready: 0,
    admins: 0,
    warning: 0,
    temporary: 0,
    permanent: 0,
  },
  sessions: { active: 0, users: 0, devices: [], browsers: [], spread: [] },
  storage: {
    documents: 0,
    avatars: 0,
    announcements: 0,
    feedback: 0,
    documentsLimit: 100,
    announcementsLimit: 100,
    feedbackLimit: 100,
  },
  checks: [{ id: "https", state: "ok" }],
  lastMaintenance: null,
};

describe("số liệu trang An ninh", () => {
  it("ngày không có sự kiện là 0, ngày cuối là hôm nay", () => {
    expect(getDailyCounts(report, ["rate_limit"])).toEqual([
      0, 0, 0, 0, 2, 0, 4,
    ]);
    expect(countKinds(report, ["rate_limit"])).toBe(6);
  });

  it("chỉ so với kỳ trước khi nhật ký đủ dài", () => {
    expect(getChange(report, ["rate_limit"])).toBe(-4);
    expect(
      getChange({ ...report, since: "2026-12-29T00:00:00.000Z" }, [
        "rate_limit",
      ]),
    ).toBeNull();
  });

  it("gộp khoảng dài theo bảy ngày mà không mất con số nào", () => {
    const days = Array.from({ length: 90 }, (_, index) => String(index));
    const bars = foldDays(
      days,
      days.map(() => 1),
    );
    expect(bars).toHaveLength(13);
    expect(bars[0]).toEqual({ from: "0", days: 6, value: 6 });
    expect(bars.at(-1)).toEqual({ from: "83", days: 7, value: 7 });
    expect(
      foldDays(days.slice(0, 30), days.slice(0, 30).map(Number)),
    ).toHaveLength(30);
  });

  it("gộp giờ thành khung ba giờ", () => {
    const slots = getHourSlots(report);
    expect(slots).toHaveLength(8);
    expect(slots[0]).toEqual({ from: 0, to: 3, count: 3 });
    expect(slots[7].count).toBe(5);
  });

  it("báo ngay khi có người thử vào khu quản trị hoặc cấu hình hỏng", () => {
    const alerts = getSecurityAlerts({
      ...report,
      checks: [{ id: "https", state: "fail" }],
    });
    expect(alerts[0]).toMatchObject({ id: "checks", tone: "overdue" });
    expect(alerts.some(({ section }) => section === "events")).toBe(true);
  });
});
