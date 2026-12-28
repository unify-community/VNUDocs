import { describe, expect, it } from "vitest";
import { buildQueue, compareCases, getCaseUrgency } from "./admin-queue";
import type { TakedownRecord } from "./takedown";
import type { Document, Report } from "./types";

const now = "2027-06-20T12:00:00+07:00";
const makeCase = (id: string, change: Partial<TakedownRecord> = {}) => ({
  id,
  documentId: id,
  track: "B" as const,
  requesterType: "rights_holder" as const,
  status: "received" as const,
  receivedAt: "2027-06-19T12:00:00+07:00",
  dueAt: "2027-06-22T12:00:00+07:00",
  hiddenAt: null,
  counterDeadlineAt: null,
  counteredAt: null,
  counterRejection: null,
  resolvedAt: null,
  ...change,
});
const overdue = makeCase("qua-han", { dueAt: "2027-06-18T12:00:00+07:00" });
const urgent = makeCase("khan-cap", { track: "A", dueAt: null });
const near = makeCase("sap-han");
const far = makeCase("con-lau", {
  status: "hidden",
  hiddenAt: now,
  counterDeadlineAt: "2027-06-30T23:59:59+07:00",
});
const closed = makeCase("da-dong", { status: "removed", resolvedAt: now });

const report = {
  id: "bao-cao",
  documentId: "x",
  reason: "malware",
  status: "open",
  createdAt: "2027-06-18T12:00:00+07:00",
} as Report;
const document = {
  id: "tai-lieu",
  title: "[Mẫu] Đề",
  type: "exam",
  uploadedAt: "2027-06-17T12:00:00+07:00",
} as Document;

describe("buildQueue", () => {
  const build = (cases: ReturnType<typeof makeCase>[]) =>
    buildQueue(
      {
        documents: [document],
        cases,
        reports: [report, { ...report, id: "xong", status: "resolved" }],
        getTitle: (id) => id,
      },
      now,
    );

  it("quá hạn, khẩn cấp, sắp hạn, báo cáo, tài liệu, còn lâu", () => {
    expect(
      build([far, near, closed, urgent, overdue]).map(({ id }) => id),
    ).toEqual([
      "qua-han",
      "khan-cap",
      "sap-han",
      "bao-cao",
      "tai-lieu",
      "con-lau",
    ]);
  });

  it("quá hạn có chữ, không chỉ có màu", () => {
    expect(build([overdue])[0]).toMatchObject({
      tone: "overdue",
      label: "Quá hạn 2 ngày",
    });
  });

  it("hết hạn phản đối thì nhắc gỡ hẳn", () => {
    const [item] = build([
      { ...far, counterDeadlineAt: "2027-06-18T23:59:59+07:00" },
    ]);
    expect(item?.detail).toBe("Hết hạn phản đối, gỡ hẳn được");
  });
});

it("hồ sơ đã đóng không còn mức gấp và đứng cuối", () => {
  expect(getCaseUrgency(closed, now)).toBeNull();
  expect(
    [closed, far, overdue]
      .toSorted((a, b) => compareCases(a, b, now))
      .map(({ id }) => id),
  ).toEqual(["qua-han", "con-lau", "da-dong"]);
});
