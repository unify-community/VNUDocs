import { describe, expect, it } from "vitest";
import { getDisputeStatus } from "./dispute-status";
import type { TakedownRecord } from "./takedown";

const now = "2027-06-20T12:00:00+07:00";
const hidden: TakedownRecord = {
  documentId: "a",
  track: "B",
  requesterType: "rights_holder",
  status: "hidden",
  receivedAt: "2027-06-13T09:00:00+07:00",
  dueAt: "2027-06-16T09:00:00+07:00",
  hiddenAt: "2027-06-15T09:00:00+07:00",
  counterDeadlineAt: "2027-06-30T23:59:59+07:00",
  counteredAt: null,
  counterRejection: null,
  resolvedAt: null,
};

describe("getDisputeStatus", () => {
  it.each<[string, Partial<TakedownRecord>]>([
    ["Còn 10 ngày", {}],
    ["Đã quá hạn phản đối", { counterDeadlineAt: "2027-06-19T23:59:59+07:00" }],
    ["Tạm ẩn khẩn cấp", { track: "A", counterDeadlineAt: null }],
    ["Đang chờ xử lý", { status: "received", hiddenAt: null }],
    ["Đã gửi phản đối", { status: "countered", counteredAt: now }],
    ["Đã khôi phục", { status: "restored", resolvedAt: now }],
    ["Đã gỡ hẳn", { status: "removed", resolvedAt: now }],
    ["Yêu cầu không được chấp nhận", { status: "dismissed", resolvedAt: now }],
  ])("%s", (title, change) => {
    const status = getDisputeStatus({ ...hidden, ...change }, now);
    expect(status.title).toBe(title);
    expect(status.isUrgent).toBe(title === "Còn 10 ngày");
  });

  it("cơ quan nhà nước: nói rõ 24 giờ và không qua phản đối", () => {
    const record = {
      ...hidden,
      requesterType: "authority",
      status: "received",
      hiddenAt: null,
    } as const;
    const { detail } = getDisputeStatus(record, now);
    expect(detail).toContain("24 giờ");
    expect(detail).toContain("không qua bước phản đối");
    expect(
      getDisputeStatus({ ...record, status: "hidden", hiddenAt: now }, now)
        .isUrgent,
    ).toBe(false);
  });

  it("gỡ hẳn sau phản đối thì đọc được lý do", () => {
    const record = {
      ...hidden,
      status: "removed",
      resolvedAt: now,
      counterRejection: "Giấy phép đã hết hiệu lực.",
    } as const;
    expect(getDisputeStatus(record, now).detail).toContain(
      "Giấy phép đã hết hiệu lực.",
    );
  });

  it("nói hạn khôi phục sau khi phản đối", () => {
    const record = {
      ...hidden,
      status: "countered",
      counteredAt: now,
    } as const;
    expect(getDisputeStatus(record, now).detail).toContain("23/06/2027, 12:00");
  });
});
