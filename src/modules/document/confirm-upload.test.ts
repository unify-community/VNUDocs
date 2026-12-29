import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findUpload: vi.fn(async () => ({ sizeBytes: 10, format: "pdf" })),
  confirmUpload: vi.fn(),
  findDuplicateHash: vi.fn(),
  isHashConflict: vi.fn(() => false),
  discardUpload: vi.fn(),
  remove: vi.fn(async (key: string) => void key),
}));
vi.mock("./document.repository", () => mocks);
vi.mock("@/modules/auth/auth.service", () => ({ session: vi.fn() }));
vi.mock("@/modules/user/user.service", () => ({
  member: async () => ({ id: "an" }),
}));
vi.mock("@/lib/server/rate-limit", () => ({ rate: vi.fn() }));
vi.mock("@/lib/server/storage", () => ({
  copyAndCheck: async () => ({ fileHash: "ma-bam" }),
  remove: mocks.remove,
}));
const { confirm } = await import("./document.service");
const send = () => confirm(new Request("http://localhost/api"), "bai");

beforeEach(() => {
  vi.clearAllMocks();
  mocks.confirmUpload.mockResolvedValue(true);
  mocks.findDuplicateHash.mockResolvedValue(null);
});

it("nhận bài xong thì chỉ xóa tệp tạm", async () => {
  expect(await send()).toEqual({ id: "bai", status: "pending" });
  expect(mocks.remove.mock.calls).toEqual([["tmp/bai"]]);
});

it("tệp trùng với bài khác thì từ chối và dọn cả hai bản", async () => {
  mocks.confirmUpload.mockRejectedValue(new Error("trùng"));
  mocks.isHashConflict.mockReturnValueOnce(true);
  mocks.findDuplicateHash.mockResolvedValue({ id: "khac", status: "pending" });
  await expect(send()).rejects.toThrow("FILE_PENDING");
  expect(mocks.remove.mock.calls).toEqual([
    [expect.stringMatching(/^documents\/bai\//)],
    ["tmp/bai"],
  ]);
  expect(mocks.discardUpload).toHaveBeenCalledWith("bai", "an");
});

it("bài đã được xác nhận rồi thì bỏ bản sao vừa tạo", async () => {
  mocks.confirmUpload.mockResolvedValue(false);
  await expect(send()).rejects.toThrow("ALREADY_CONFIRMED");
  expect(mocks.remove.mock.calls).toEqual([
    [expect.stringMatching(/^documents\/bai\//)],
  ]);
});
