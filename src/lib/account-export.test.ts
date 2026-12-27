import { describe, expect, it } from "vitest";
import { buildAccountExport, type AccountExportInput } from "./account-export";

const input = {
  user: {
    id: "u1",
    nickname: "thu",
    avatarUrl: null,
    school: "uet",
    faculty: "Khoa thử",
    cohort: "K68",
    role: "student",
    showOnLeaderboard: true,
    lock: null,
  },
  contributions: [],
  consentLogs: [],
  disputes: [
    {
      id: "GB-1",
      documentId: "d1",
      track: "B",
      requesterType: "rights_holder",
      status: "hidden",
      receivedAt: "2027-06-13T09:00:00+07:00",
      dueAt: null,
      hiddenAt: "2027-06-15T09:00:00+07:00",
      counterDeadlineAt: null,
      counteredAt: null,
      counterRejection: null,
      resolvedAt: null,
      details: { requester: { name: "Người khác" } },
    },
  ],
  votes: [{ documentId: "d2", value: 1 }],
  bookmarkedDocumentIds: ["d3"],
  reportedDocumentIds: [],
  requestedCourseSlugs: ["mon"],
  exportedAt: "2027-06-20T12:00:00+07:00",
  isSample: true,
} as unknown as AccountExportInput;

describe("buildAccountExport", () => {
  it("có hồ sơ, hoạt động, và ghi rõ là dữ liệu mẫu", () => {
    const result = buildAccountExport(input);
    expect(result.note).toContain("Dữ liệu mẫu");
    expect(result.profile.nickname).toBe("thu");
    expect(result.votes).toEqual([{ documentId: "d2", value: 1 }]);
    expect(result.requestedCourseSlugs).toEqual(["mon"]);
  });

  it("không lộ thông tin bên yêu cầu gỡ bỏ", () => {
    expect(JSON.stringify(buildAccountExport(input))).not.toContain(
      "Người khác",
    );
  });
});
