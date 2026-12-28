import { ApiError } from "./api-error";

const getAbortReason = (signal: AbortSignal) =>
  signal.reason instanceof Error
    ? signal.reason
    : new DOMException("Đã hủy", "AbortError");

/**
 * PUT tệp thẳng lên kho. Dùng XMLHttpRequest vì fetch chưa báo được tiến trình
 * gửi. `onProgress` nhận số từ 0 tới 1.
 */
export function putFile(
  { url, mime }: { url: string; mime: string },
  body: Blob,
  {
    signal,
    onProgress,
  }: { signal?: AbortSignal; onProgress?: (fraction: number) => void } = {},
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(getAbortReason(signal));
      return;
    }
    const request = new XMLHttpRequest();
    const abort = () => request.abort();
    const finish = (error?: Error) => {
      signal?.removeEventListener("abort", abort);
      if (error === undefined) resolve();
      else reject(error);
    };
    const fail = () => finish(new ApiError(request.status, "R2_UPLOAD_FAILED"));
    request.upload.onprogress = ({ lengthComputable, loaded, total }) => {
      if (lengthComputable && total > 0) onProgress?.(loaded / total);
    };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) finish();
      else fail();
    };
    request.onerror = fail;
    request.ontimeout = fail;
    request.onabort = () => {
      if (signal?.aborted) finish(getAbortReason(signal));
      else fail();
    };
    signal?.addEventListener("abort", abort, { once: true });
    request.open("PUT", url);
    request.setRequestHeader("Content-Type", mime);
    request.send(body);
  });
}
