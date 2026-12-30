import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ApiError } from "./api-error";
import { createDocumentUploader } from "./document-upload";

const api = vi.hoisted(() => ({
  startUpload: vi.fn(),
  confirmUpload: vi.fn(),
  getOwnDocuments: vi.fn(),
}));
const putFile = vi.hoisted(() => vi.fn());
vi.mock("./client-api", () => api);
vi.mock("./put-file", () => ({ putFile }));

const file = new Blob(["%PDF-"]);
const metadata = {
  title: "Đề giữa kỳ",
  courseSlug: "uet-cs1058",
  type: "exam",
  copyright: true,
} as const;
const lost = new ApiError(0, "NETWORK");

function setUp() {
  const upload = createDocumentUploader();
  const steps: string[] = [];
  const send = (body: Blob = file, title: string = metadata.title) => {
    const result = upload(
      body,
      "de.pdf",
      { ...metadata, title },
      {
        signal: new AbortController().signal,
        onProgress: ({ step }) => steps.push(step),
      },
    );
    // Lỗi được đọc sau khi đồng hồ giả chạy hết.
    result.catch(() => undefined);
    return result;
  };
  return { send, steps };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("crypto", {});
  vi.resetAllMocks();
  api.startUpload.mockImplementation(async () => ({
    id: `tai-lieu-${api.startUpload.mock.calls.length}`,
    url: "https://kho.test/tep",
    mime: "application/pdf",
  }));
  putFile.mockResolvedValue(undefined);
  api.confirmUpload.mockResolvedValue({ id: "tai-lieu-1" });
  api.getOwnDocuments.mockResolvedValue([]);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("xin lượt, gửi tệp rồi xác nhận, không gửi tên giảng viên", async () => {
  vi.unstubAllGlobals();
  const { send, steps } = setUp();
  await expect(send()).resolves.toEqual({
    id: "tai-lieu-1",
  });
  const [body] = api.startUpload.mock.calls[0];
  expect(body).toEqual({
    ...metadata,
    sha256: "38523c087796e5d5dd1cf9bad1fb026781a838dd9dd2cf8af58b9f6502a46778",
    filename: "de.pdf",
    sizeBytes: 5,
  });
  expect(steps).toEqual(["sending", "sending", "checking"]);
});

it("mất mạng lúc xác nhận thì tự gọi lại, không gửi lại tệp", async () => {
  api.confirmUpload.mockRejectedValueOnce(lost).mockRejectedValueOnce(lost);
  const result = setUp().send();
  await vi.runAllTimersAsync();
  await expect(result).resolves.toMatchObject({ id: "tai-lieu-1" });
  expect(putFile).toHaveBeenCalledTimes(1);
  expect(api.confirmUpload).toHaveBeenCalledTimes(3);
});

it("bấm gửi lại trong 15 phút thì chỉ xác nhận tiếp", async () => {
  api.confirmUpload.mockRejectedValue(lost);
  const { send } = setUp();
  const first = send();
  await vi.runAllTimersAsync();
  await expect(first).rejects.toBe(lost);
  api.confirmUpload.mockResolvedValue({});
  vi.advanceTimersByTime(10 * 60 * 1000);
  await expect(send()).resolves.toMatchObject({ id: "tai-lieu-1" });
  expect(api.startUpload).toHaveBeenCalledTimes(1);
  expect(putFile).toHaveBeenCalledTimes(1);
});

it("quá 15 phút hoặc đổi nội dung thì bắt đầu lượt mới", async () => {
  api.confirmUpload.mockRejectedValue(lost);
  const { send } = setUp();
  const first = send();
  await vi.runAllTimersAsync();
  await expect(first).rejects.toBe(lost);
  api.confirmUpload.mockRejectedValue(new ApiError(429, "RATE_LIMIT"));
  await expect(send(file, "Tên khác")).rejects.toThrow("RATE_LIMIT");
  expect(api.startUpload).toHaveBeenCalledTimes(2);
  api.confirmUpload.mockResolvedValue({});
  vi.advanceTimersByTime(15 * 60 * 1000);
  await send(file, "Tên khác");
  expect(api.startUpload).toHaveBeenCalledTimes(3);
});

it("câu trả lời bị mất nhưng máy chủ đã nhận thì tính là xong", async () => {
  api.confirmUpload
    .mockRejectedValueOnce(lost)
    .mockRejectedValue(new ApiError(404, "UPLOAD"));
  api.getOwnDocuments.mockResolvedValue([
    { id: "tai-lieu-1", status: "pending" },
  ]);
  const result = setUp().send();
  await vi.runAllTimersAsync();
  await expect(result).resolves.toEqual({
    id: "tai-lieu-1",
  });
});

it("tệp bị máy chủ từ chối thì báo ngay và lần sau xin lượt mới", async () => {
  const wrong = new ApiError(415, "PDF");
  api.confirmUpload.mockRejectedValue(wrong);
  const { send } = setUp();
  await expect(send()).rejects.toBe(wrong);
  expect(api.confirmUpload).toHaveBeenCalledTimes(1);
  api.confirmUpload.mockResolvedValue({});
  await send();
  expect(api.startUpload).toHaveBeenCalledTimes(2);
});

it("gửi tệp lỗi vì mạng thì thử lại bằng đúng địa chỉ cũ", async () => {
  putFile.mockRejectedValueOnce(new ApiError(0, "R2_UPLOAD_FAILED"));
  const { send } = setUp();
  await expect(send()).rejects.toThrow("R2_UPLOAD_FAILED");
  expect(api.confirmUpload).not.toHaveBeenCalled();
  await send();
  expect(api.startUpload).toHaveBeenCalledTimes(1);
});

it("không PUT tệp đã có khi máy chủ từ chối cấp lượt", async () => {
  const conflict = new ApiError(409, "FILE_PUBLISHED");
  api.startUpload.mockRejectedValueOnce(conflict);
  await expect(setUp().send()).rejects.toBe(conflict);
  expect(putFile).not.toHaveBeenCalled();
  expect(api.confirmUpload).not.toHaveBeenCalled();
});

it("lần gọi lại không thấy tệp tạm vì máy chủ đã nhận thì tính là xong", async () => {
  api.confirmUpload
    .mockRejectedValueOnce(lost)
    .mockRejectedValue(new ApiError(409, "UPLOAD_MISSING"));
  api.getOwnDocuments.mockResolvedValue([
    { id: "tai-lieu-1", status: "pending" },
  ]);
  const result = setUp().send();
  await vi.runAllTimersAsync();
  await expect(result).resolves.toEqual({ id: "tai-lieu-1" });
});
