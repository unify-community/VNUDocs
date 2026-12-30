import type { UploadMetadata } from "@/modules/document/document.types";
import { ApiError, isApiError } from "./api-error";
import { confirmUpload, getOwnDocuments, startUpload } from "./client-api";
import { putFile } from "./put-file";

const SECOND_MS = 1000;
/** Địa chỉ PUT dùng được 300 giây, chừa chỗ cho lúc gửi. */
const PUT_URL_MS = 240 * SECOND_MS;
/** Máy chủ nhận xác nhận trong 15 phút từ lúc cấp lượt, chừa 30 giây. */
const CONFIRM_MS = (15 * 60 - 30) * SECOND_MS;
/** Mất mạng một lát thì tự gọi lại, sau đó mới báo để người dùng bấm. */
const RETRY_DELAYS_MS = [1, 3, 6].map((seconds) => seconds * SECOND_MS);

export type UploadProgress =
  { step: "sending"; fraction: number } | { step: "checking" };

export interface UploadOptions {
  signal: AbortSignal;
  onProgress: (progress: UploadProgress) => void;
}

export interface UploadResult {
  id: string;
}

async function digestFile(file: Blob) {
  if (!globalThis.crypto?.subtle) return undefined;
  const hash = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

interface Attempt {
  file: Blob;
  metadataKey: string;
  id: string;
  url: string;
  mime: string;
  startedAt: number;
  /** Tệp đã nằm trên kho, chỉ còn chờ xác nhận. */
  isStored: boolean;
}

const wait = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

/** Chưa biết máy chủ đã làm hay chưa, hoặc máy chủ bảo chờ: gọi lại được. */
const isUncertain = (error: unknown) =>
  error instanceof ApiError && (error.status === 0 || error.status >= 500);
const canRetryLater = (error: unknown) =>
  isUncertain(error) ||
  (error instanceof ApiError && [401, 429].includes(error.status));

/** Lần xác nhận trước có thể đã xong mà câu trả lời bị mất. */
async function isAlreadySent(id: string): Promise<boolean> {
  const recent = await getOwnDocuments("limit=100&offset=0");
  return recent.some((item) => item.id === id && item.status !== "uploading");
}

async function confirm(id: string, isRepeated: boolean): Promise<UploadResult> {
  let mayBeSent = isRepeated;
  for (let index = 0; ; index += 1) {
    try {
      await confirmUpload(id);
      return { id };
    } catch (error) {
      const isGone =
        isApiError(error, "UPLOAD") ||
        isApiError(error, "UPLOAD_MISSING") ||
        isApiError(error, "ALREADY_CONFIRMED");
      if (isGone && mayBeSent && (await isAlreadySent(id))) {
        return { id };
      }
      const delay = RETRY_DELAYS_MS[index];
      if (!isUncertain(error) || delay === undefined) throw error;
      mayBeSent = true;
      await wait(delay);
    }
  }
}

/**
 * Gửi tài liệu mới: xin lượt, PUT lên kho rồi xác nhận. Lỗi giữa chừng thì gọi
 * lại với đúng tệp và mô tả đó sẽ làm tiếp từ bước còn thiếu, không tốn thêm một
 * lượt tải lên trong ngày. Mỗi biểu mẫu giữ một hàm riêng.
 */
export function createDocumentUploader() {
  let attempt: Attempt | null = null;
  let hasConfirmFailed = false;

  return async (
    file: Blob,
    fileName: string,
    metadata: UploadMetadata,
    { signal, onProgress }: UploadOptions,
  ): Promise<UploadResult> => {
    const metadataKey = JSON.stringify(metadata);
    const age = attempt === null ? 0 : Date.now() - attempt.startedAt;
    const isReusable =
      attempt !== null &&
      attempt.file === file &&
      attempt.metadataKey === metadataKey &&
      age < (attempt.isStored ? CONFIRM_MS : PUT_URL_MS);
    if (!isReusable || attempt === null) {
      onProgress({ step: "sending", fraction: 0 });
      hasConfirmFailed = false;
      // Optional early check only. The server always hashes the stored copy.
      const sha256 = await digestFile(file).catch(() => undefined);
      attempt = {
        file,
        metadataKey,
        startedAt: Date.now(),
        isStored: false,
        ...(await startUpload(
          { ...metadata, sha256, filename: fileName, sizeBytes: file.size },
          signal,
        )),
      };
    }
    const current = attempt;
    if (!current.isStored) {
      onProgress({ step: "sending", fraction: 0 });
      try {
        await putFile(current, file, {
          signal,
          onProgress: (fraction) => onProgress({ step: "sending", fraction }),
        });
      } catch (error) {
        // Kho từ chối địa chỉ này thì lần sau phải xin địa chỉ mới.
        if (!isUncertain(error)) attempt = null;
        throw error;
      }
      current.isStored = true;
    }
    // Từ đây máy chủ đang kiểm tra tệp nên không hủy được nữa.
    onProgress({ step: "checking" });
    try {
      const result = await confirm(current.id, hasConfirmFailed);
      attempt = null;
      return result;
    } catch (error) {
      hasConfirmFailed = true;
      // Tệp bị từ chối thì lần sau phải xin lượt mới.
      if (!canRetryLater(error)) attempt = null;
      throw error;
    }
  };
}
