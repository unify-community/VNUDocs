import { afterEach, describe, expect, it, vi } from "vitest";

const saved = new Map<string, string>();
vi.stubGlobal("window", {
  localStorage: {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  },
});
const { isTakedownRecord, mergeCases, submitTakedown } =
  await import("./takedown-store");

afterEach(() => saved.clear());

const readSaved = (): Record<string, unknown> =>
  JSON.parse(saved.get("vnudocs:mock-takedowns") ?? "{}");

describe("hồ sơ lưu trong trình duyệt", () => {
  it("chỉ có tài liệu, luồng, trạng thái và thời điểm", () => {
    const form = {
      documentId: "tai-lieu",
      track: "B",
      requesterType: "rights_holder",
      name: "Họ tên thử",
      idNumber: "000000000000",
    } as const;
    const id = submitTakedown(form);
    const record = readSaved()[id];
    expect(isTakedownRecord(record)).toBe(true);
    expect(Object.keys(record as object).toSorted()).toEqual([
      "counterDeadlineAt",
      "counteredAt",
      "documentId",
      "dueAt",
      "hiddenAt",
      "receivedAt",
      "resolvedAt",
      "status",
      "track",
    ]);
    expect(saved.get("vnudocs:mock-takedowns")).not.toContain("Họ tên thử");
  });

  it("bỏ bản ghi hỏng", () => {
    expect(isTakedownRecord({ documentId: "x", track: "C" })).toBe(false);
    expect(isTakedownRecord(null)).toBe(false);
  });

  it("hồ sơ mới không có phần chi tiết", () => {
    submitTakedown({ documentId: "x", track: "A", requesterType: "other" });
    const records = readSaved() as Parameters<typeof mergeCases>[1];
    expect(mergeCases([], records)[0]).toMatchObject({
      documentId: "x",
      details: null,
      dueAt: null,
    });
  });
});
