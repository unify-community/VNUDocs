import { describe, expect, it } from "vitest";
import {
  applyAction,
  applyCounter,
  canCounter,
  getAllowedActions,
  getAuthorityDeadline,
  getCounterDeadline,
  getCounterDeadlineOf,
  getCurrentDeadline,
  getHideDeadline,
  getReceivedDeadline,
  getRemaining,
  getRestoreDeadline,
  needsRejectionReason,
  publicHolidays,
} from "./takedown";

const request = {
  track: "B",
  requesterType: "rights_holder",
  status: "hidden",
  documentId: "tai-lieu",
  receivedAt: "2027-06-13T09:00:00+07:00",
  hiddenAt: "2027-06-15T09:00:00+07:00",
  counterDeadlineAt: null,
  counteredAt: null,
  counterRejection: null,
  dueAt: "2027-06-16T09:00:00+07:00",
  resolvedAt: null,
} as const;

describe("hạn theo giờ", () => {
  it("24 giờ cho cơ quan nhà nước, 72 giờ để tạm ẩn và khôi phục", () => {
    const at = "2027-06-19T16:00:00+07:00";
    expect(getAuthorityDeadline(at)).toBe("2027-06-20T16:00:00+07:00");
    expect(getHideDeadline(at)).toBe("2027-06-22T16:00:00+07:00");
    expect(getRestoreDeadline(at)).toBe("2027-06-22T16:00:00+07:00");
  });

  it("nhận thời điểm ở múi giờ khác, trả về giờ Việt Nam", () => {
    expect(getAuthorityDeadline("2027-06-19T20:30:00Z")).toBe(
      "2027-06-21T03:30:00+07:00",
    );
  });
});

describe("getCounterDeadline", () => {
  it("bỏ qua thứ Bảy, Chủ nhật và không tính ngày tạm ẩn", () => {
    expect(getCounterDeadline("2027-06-15T09:00:00+07:00")).toBe(
      "2027-06-29T23:59:59+07:00",
    );
  });

  it("tạm ẩn cuối tuần thì đếm từ thứ Hai", () => {
    expect(getCounterDeadline("2027-06-19T10:00:00+07:00")).toBe(
      "2027-07-02T23:59:59+07:00",
    );
  });

  it("lấy ngày theo giờ Việt Nam", () => {
    // 18:00 UTC thứ Hai là 01:00 thứ Ba ở Việt Nam.
    expect(getCounterDeadline("2027-06-14T18:00:00Z")).toBe(
      "2027-06-29T23:59:59+07:00",
    );
  });

  it("bỏ qua ngày lễ trong danh sách", () => {
    expect(
      getCounterDeadline("2027-08-24T09:00:00+07:00", [
        "2027-09-02",
        "2027-09-03",
      ]),
    ).toBe("2027-09-09T23:59:59+07:00");
  });

  it("lịch có sẵn bỏ qua Tết và ngày nghỉ bù", () => {
    expect(getCounterDeadline("2027-02-01T09:00:00+07:00")).toBe(
      "2027-02-22T23:59:59+07:00",
    );
  });

  it("ngày nghỉ trong lịch đều là ngày trong tuần", () => {
    for (const day of publicHolidays) {
      expect([1, 2, 3, 4, 5]).toContain(new Date(day).getUTCDay());
    }
  });

  it("ưu tiên hạn đã ghi, và chỉ có ở luồng B", () => {
    const counterDeadlineAt = "2027-06-30T23:59:59+07:00";
    expect(getCounterDeadlineOf({ ...request, counterDeadlineAt })).toBe(
      counterDeadlineAt,
    );
    expect(getCounterDeadlineOf(request)).toBe("2027-06-29T23:59:59+07:00");
    expect(getCounterDeadlineOf({ ...request, track: "A" })).toBeNull();
  });
});

describe("getRemaining", () => {
  const now = "2027-06-20T12:00:00+07:00";
  it.each([
    ["2027-06-30T23:59:59+07:00", "Còn 10 ngày", false],
    ["2027-06-21T23:00:00+07:00", "Còn 35 giờ", false],
    ["2027-06-20T12:20:00+07:00", "Còn 20 phút", false],
    [now, "Còn 1 phút", false],
    ["2027-06-20T11:59:59+07:00", "Quá hạn 1 phút", true],
    ["2027-06-20T09:00:00+07:00", "Quá hạn 3 giờ", true],
    ["2027-06-15T12:00:00+07:00", "Quá hạn 5 ngày", true],
  ])("%s", (deadline, label, isOverdue) => {
    expect(getRemaining(deadline, now)).toEqual({ label, isOverdue });
  });
});

describe("hạn của việc đang chờ", () => {
  it("lúc nhận", () => {
    const receivedAt = request.receivedAt;
    const get = (track: "A" | "B", requesterType: "authority" | "other") =>
      getReceivedDeadline({ track, requesterType, receivedAt });
    expect(get("B", "other")).toBe("2027-06-16T09:00:00+07:00");
    expect(get("B", "authority")).toBe("2027-06-14T09:00:00+07:00");
    expect(get("A", "authority")).toBe("2027-06-14T09:00:00+07:00");
    expect(get("A", "other")).toBeNull();
  });

  it("theo trạng thái", () => {
    expect(getCurrentDeadline({ ...request, status: "received" })).toBe(
      request.dueAt,
    );
    expect(getCurrentDeadline(request)).toBe("2027-06-29T23:59:59+07:00");
    expect(
      getCurrentDeadline({
        ...request,
        status: "countered",
        counteredAt: "2027-06-18T10:00:00+07:00",
      }),
    ).toBe("2027-06-21T10:00:00+07:00");
    expect(getCurrentDeadline({ ...request, status: "removed" })).toBeNull();
  });
});

describe("việc được làm", () => {
  const during = "2027-06-20T12:00:00+07:00";
  const after = "2027-06-30T00:00:00+07:00";
  const actions = (
    change: Partial<Parameters<typeof getAllowedActions>[0]>,
    now = during,
  ) =>
    getAllowedActions({ ...request, ...change }, now).map(
      ({ action, isLocked }) => (isLocked ? `${action} khóa` : action),
    );

  it("luồng A", () => {
    expect(actions({ track: "A", status: "received" })).toEqual([
      "hide",
      "dismiss",
    ]);
    expect(actions({ track: "A" })).toEqual(["remove", "restore"]);
  });

  it("luồng B chỉ gỡ hẳn được khi hết hạn phản đối", () => {
    expect(actions({ status: "received" })).toEqual(["hide", "dismiss"]);
    expect(actions({})).toEqual(["remove khóa"]);
    expect(actions({}, "2027-06-29T23:59:59+07:00")).toEqual(["remove khóa"]);
    expect(actions({}, after)).toEqual(["remove"]);
  });

  it("cơ quan nhà nước: gỡ hẳn ngay sau khi kiểm tra, kể cả hồ sơ bản quyền", () => {
    const requesterType = "authority";
    for (const track of ["A", "B"] as const) {
      const received = {
        ...request,
        track,
        requesterType,
        status: "received",
        hiddenAt: null,
      } as const;
      expect(actions(received)).toEqual(["remove", "dismiss"]);
      expect(applyAction(received, "remove", during)).toMatchObject({
        status: "removed",
        resolvedAt: during,
      });
      expect(actions({ track, requesterType })).toEqual(["remove", "restore"]);
      expect(canCounter({ ...request, track, requesterType }, during)).toBe(
        false,
      );
      expect(
        getCounterDeadlineOf({ ...request, track, requesterType }),
      ).toBeNull();
    }
  });

  it("phản đối không hợp lệ: hết hạn mới gỡ hẳn được và phải ghi lý do", () => {
    const countered = {
      ...request,
      status: "countered",
      counteredAt: during,
    } as const;
    const reason = " Giấy phép đã hết hiệu lực. ";
    expect(actions({ status: "countered" })).toEqual([
      "restore",
      "remove khóa",
    ]);
    expect(actions({ status: "countered" }, after)).toEqual([
      "restore",
      "remove",
    ]);
    expect(applyAction(countered, "remove", during, reason)).toBe(countered);
    expect(applyAction(countered, "remove", after)).toBe(countered);
    expect(applyAction(countered, "remove", after, "  ")).toBe(countered);
    expect(applyAction(countered, "remove", after, reason)).toMatchObject({
      status: "removed",
      resolvedAt: after,
      counterRejection: "Giấy phép đã hết hiệu lực.",
    });
    expect(needsRejectionReason(countered, "remove")).toBe(true);
    expect(needsRejectionReason(countered, "restore")).toBe(false);
    expect(needsRejectionReason(request, "remove")).toBe(false);
  });

  it.each(["restored", "removed", "dismissed"] as const)(
    "hồ sơ đã đóng: %s",
    (status) => expect(actions({ status })).toEqual([]),
  );

  it("chỉ phản đối được ở luồng B, đang tạm ẩn và còn hạn", () => {
    expect(canCounter(request, during)).toBe(true);
    expect(canCounter(request, after)).toBe(false);
    expect(canCounter({ ...request, track: "A" }, during)).toBe(false);
    expect(canCounter({ ...request, status: "countered" }, during)).toBe(false);
  });

  it("tạm ẩn, phản đối rồi khôi phục", () => {
    const received = {
      ...request,
      status: "received",
      hiddenAt: null,
    } as const;
    const hidden = applyAction(received, "hide", during);
    expect(hidden).toMatchObject({
      status: "hidden",
      hiddenAt: during,
      counterDeadlineAt: "2027-07-02T23:59:59+07:00",
    });
    const countered = applyCounter(hidden, during);
    expect(countered).toMatchObject({
      status: "countered",
      counteredAt: during,
    });
    expect(applyAction(countered, "restore", during)).toMatchObject({
      status: "restored",
      resolvedAt: during,
    });
  });

  it("việc không được phép thì hồ sơ giữ nguyên", () => {
    expect(applyAction(request, "remove", during)).toBe(request);
    expect(applyAction(request, "restore", during)).toBe(request);
    expect(applyCounter(request, after)).toBe(request);
    expect(applyAction(request, "remove", after).status).toBe("removed");
  });

  it("luồng A không có hạn phản đối", () => {
    const received = { ...request, track: "A", status: "received" } as const;
    expect(applyAction(received, "hide", during).counterDeadlineAt).toBeNull();
  });
});
