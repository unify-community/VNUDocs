import { describe, expect, it } from "vitest";
import type { OwnDocument } from "./client-api";
import { getDaysUntilDeletion, toContribution } from "./own-documents";

const now = "2027-06-20T09:00:00+07:00";
const rejected = {
  status: "rejected",
  rejectedAt: "2027-06-10T09:00:00+07:00",
  hasFile: true,
} as const;

describe("getDaysUntilDeletion", () => {
  it("đếm từ lúc bị từ chối, tròn lên theo ngày", () => {
    expect(getDaysUntilDeletion(rejected, now)).toBe(20);
    expect(getDaysUntilDeletion(rejected, "2027-06-20T10:00:00+07:00")).toBe(
      20,
    );
    expect(getDaysUntilDeletion(rejected, "2027-08-01T09:00:00+07:00")).toBe(0);
  });

  it("tệp không còn thì là 0, bài khác thì không đếm", () => {
    expect(getDaysUntilDeletion({ ...rejected, hasFile: false }, now)).toBe(0);
    expect(getDaysUntilDeletion({ ...rejected, status: "pending" }, now)).toBe(
      null,
    );
  });
});

describe("toContribution", () => {
  const document = {
    id: "bai",
    status: "hidden",
    rejectedAt: null,
    hasFile: true,
    hasOpenTakedown: true,
  } as OwnDocument;

  it("mở hồ sơ mới nhất, bỏ qua yêu cầu không được chấp nhận", () => {
    const { disputeId, isDisputed } = toContribution(
      document,
      [
        { id: "khac", documentId: "bai-khac", status: "hidden" },
        { id: "bac", documentId: "bai", status: "dismissed" },
        { id: "moi", documentId: "bai", status: "hidden" },
        { id: "cu", documentId: "bai", status: "restored" },
      ],
      now,
    );
    expect(disputeId).toBe("moi");
    expect(isDisputed).toBe(true);
  });

  it("không có hồ sơ nào thì không có chỗ để mở", () => {
    expect(toContribution(document, [], now).disputeId).toBeNull();
  });
});
