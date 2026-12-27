import { describe, expect, it } from "vitest";
import { groupConsentLogs } from "./consent-history";
import type { ConsentLog } from "./types";

const createLog = (id: string, log: Partial<ConsentLog>): ConsentLog => ({
  id,
  userId: "user",
  documentId: null,
  docType: "privacy",
  version: "v1.0",
  purpose: "",
  action: "accepted",
  createdAt: "2027-06-20T12:00:00+07:00",
  ...log,
});

describe("groupConsentLogs", () => {
  it("gộp cam kết bản quyền trong cùng một ngày và đếm số tài liệu", () => {
    const commitment = { docType: "upload_commitment" as const };
    const entries = groupConsentLogs([
      createLog("1", { ...commitment, documentId: "a" }),
      createLog("2", { ...commitment, documentId: "b" }),
      createLog("3", {
        ...commitment,
        documentId: "c",
        createdAt: "2027-06-18T12:00:00+07:00",
      }),
    ]);
    expect(entries.map(({ documentCount }) => documentCount)).toEqual([2, 1]);
  });

  it("không gộp rút rồi đồng ý lại trong cùng một ngày", () => {
    const entries = groupConsentLogs([
      createLog("3", {}),
      createLog("2", { action: "withdrawn" }),
      createLog("1", {}),
    ]);
    expect(entries.map(({ action }) => action)).toEqual([
      "accepted",
      "withdrawn",
      "accepted",
    ]);
  });
});
