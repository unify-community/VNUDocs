import { describe, expect, it } from "vitest";
import { getCounterDeadline } from "@/lib/takedown";
import { assertActionAllowed, assertCounterOpen } from "./takedown.rules";

const hiddenAt = new Date("2026-12-01T03:00:00Z");
const deadline = new Date(getCounterDeadline(hiddenAt.toISOString()));
const before = new Date(deadline.getTime() - 1000);
const after = new Date(deadline.getTime() + 1000);

type Row = Parameters<typeof assertActionAllowed>[0];
const row = (changes: Partial<Row> = {}): Row => ({
  documentId: "tai-lieu",
  track: "B",
  requesterType: "rights_holder",
  status: "hidden",
  receivedAt: hiddenAt,
  hiddenAt,
  counterDeadlineAt: deadline,
  counterNotice: null,
  resolvedAt: null,
  ...changes,
});
const act =
  (
    changes: Partial<Row>,
    action: Parameters<typeof assertActionAllowed>[1],
    now = before,
    note?: string,
  ) =>
  () =>
    assertActionAllowed(row(changes), action, note, now);

describe("việc quản trị viên làm với hồ sơ gỡ bỏ", () => {
  it("luồng B chỉ gỡ hẳn được khi hết hạn phản đối", () => {
    expect(act({}, "remove")).toThrow("COUNTER_OPEN");
    expect(act({}, "remove", after)).not.toThrow();
    expect(act({ status: "received" }, "remove")).toThrow("TAKEDOWN_CONFLICT");
  });

  it("gỡ hẳn sau phản đối phải có lý do", () => {
    const countered = { status: "countered" };
    expect(act(countered, "restore")).not.toThrow();
    expect(act(countered, "remove", before, "Lý do")).toThrow("COUNTER_OPEN");
    expect(act(countered, "remove", after)).toThrow(
      "REJECTION_REASON_REQUIRED",
    );
    expect(act(countered, "remove", after, "Lý do")).not.toThrow();
  });

  it("yêu cầu của cơ quan nhà nước gỡ ngay, không tạm ẩn", () => {
    const authority = { requesterType: "authority", status: "received" };
    expect(act(authority, "remove")).not.toThrow();
    expect(act(authority, "hide")).toThrow("TAKEDOWN_CONFLICT");
  });

  it("hồ sơ đã đóng thì không làm gì thêm", () => {
    for (const action of ["hide", "restore", "remove", "dismiss"] as const) {
      expect(act({ status: "removed" }, action)).toThrow("TAKEDOWN_CONFLICT");
    }
  });

  it("chỉ nhận phản đối ở luồng B, còn hạn và không phải cơ quan nhà nước", () => {
    expect(() => assertCounterOpen(row(), before)).not.toThrow();
    for (const [changes, now] of [
      [{}, after],
      [{ track: "A" }, before],
      [{ requesterType: "authority" }, before],
      [{ status: "countered" }, before],
    ] as const) {
      expect(() => assertCounterOpen(row(changes), now)).toThrow(
        "COUNTER_CLOSED",
      );
    }
  });
});
