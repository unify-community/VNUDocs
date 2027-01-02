import { afterEach, expect, it, vi } from "vitest";
import { putFile } from "./put-file";

class FakeRequest {
  static last: FakeRequest;
  status = 0;
  headers: Record<string, string> = {};
  upload: { onprogress?: (event: object) => void } = {};
  onload?: () => void;
  onerror?: () => void;
  onabort?: () => void;
  constructor() {
    FakeRequest.last = this;
  }
  open = vi.fn();
  send = vi.fn();
  setRequestHeader(name: string, value: string) {
    this.headers[name] = value;
  }
  abort() {
    this.onabort?.();
  }
  reply(status: number) {
    this.status = status;
    this.onload?.();
  }
}
vi.stubGlobal("XMLHttpRequest", FakeRequest);
afterEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
});

const target = { url: "https://kho.test/tep", mime: "application/pdf" };
const file = new Blob(["%PDF-"]);

it("không ngắt mạng chậm, nhưng ngắt khi kho im lặng sau 100%", async () => {
  vi.useFakeTimers();
  const result = putFile(target, file);
  const request = FakeRequest.last;
  const abort = vi.spyOn(request, "abort");
  for (const loaded of [1, 2, 3, 4]) {
    vi.advanceTimersByTime(25_000);
    request.upload.onprogress?.({ lengthComputable: true, loaded, total: 4 });
  }
  vi.advanceTimersByTime(29_999);
  expect(abort).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  await expect(result).rejects.toMatchObject({
    status: 0,
    code: "UPLOAD_TIMEOUT",
  });
  expect(abort).toHaveBeenCalledOnce();
});

it("dọn đồng hồ sau khi gửi xong hoặc hủy", async () => {
  vi.useFakeTimers();
  const result = putFile(target, file);
  FakeRequest.last.reply(200);
  await result;
  const controller = new AbortController();
  const canceled = putFile(target, file, { signal: controller.signal });
  controller.abort();
  await expect(canceled).rejects.toMatchObject({ name: "AbortError" });
  expect(vi.getTimerCount()).toBe(0);
});

it("báo tiến trình và gửi đúng loại tệp", async () => {
  const onProgress = vi.fn();
  const result = putFile(target, file, { onProgress });
  const request = FakeRequest.last;
  request.upload.onprogress?.({ lengthComputable: true, loaded: 1, total: 4 });
  request.upload.onprogress?.({ lengthComputable: false, loaded: 2, total: 0 });
  request.reply(200);
  await result;
  expect(onProgress.mock.calls).toEqual([[0.25]]);
  expect(request.open).toHaveBeenCalledWith("PUT", target.url);
  expect(request.headers).toEqual({ "Content-Type": target.mime });
});

it("kho từ chối hoặc mất mạng thì báo lỗi kèm trạng thái", async () => {
  const refused = putFile(target, file);
  FakeRequest.last.reply(403);
  await expect(refused).rejects.toMatchObject({
    status: 403,
    code: "R2_UPLOAD_FAILED",
  });
  const offline = putFile(target, file);
  FakeRequest.last.onerror?.();
  await expect(offline).rejects.toMatchObject({ status: 0 });
});

it("hủy giữa chừng thì ngừng gửi", async () => {
  const controller = new AbortController();
  const result = putFile(target, file, { signal: controller.signal });
  controller.abort();
  await expect(result).rejects.toMatchObject({ name: "AbortError" });
  await expect(
    putFile(target, file, { signal: controller.signal }),
  ).rejects.toMatchObject({ name: "AbortError" });
});
