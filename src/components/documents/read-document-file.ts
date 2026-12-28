import { ApiError, getErrorMessage } from "@/lib/api-error";
import {
  getDocumentFile,
  type FileAction,
  type FileOwner,
} from "@/lib/document-file";

/** Vì sao chưa xem được tệp. */
export type FileProblem =
  "network" | "missing" | "broken" | "password" | "unsupported";

export class FileError extends Error {
  constructor(
    readonly problem: FileProblem,
    /** Câu nói rõ hơn cần làm gì, khi máy chủ cho biết lý do. */
    readonly detail?: string,
  ) {
    super(problem);
  }
}

/** Địa chỉ tệp chỉ dùng được 60 giây, quá hạn thì kho tệp trả 403. */
class ExpiredUrlError extends Error {}

/** Dung lượng tải về, null khi máy chủ không báo hoặc báo cỡ đã nén. */
function getTotalBytes({ headers }: Response): number | null {
  if (headers.get("content-encoding") !== null) return null;
  const total = Number(headers.get("content-length"));
  return total > 0 ? total : null;
}

/**
 * Đọc cả tệp. `onProgress` nhận phần đã xong từ 0 đến 1, hoặc null khi không
 * biết tệp nặng bao nhiêu.
 */
async function readDocumentFile(
  source: string | Blob,
  signal?: AbortSignal,
  onProgress?: (progress: number | null) => void,
): Promise<Uint8Array<ArrayBuffer>> {
  if (typeof source !== "string") {
    return new Uint8Array(
      await source.arrayBuffer().catch(() => {
        throw new FileError("missing");
      }),
    );
  }
  try {
    const response = await fetch(source, { signal });
    if (response.status === 404 || response.status === 410) {
      throw new FileError("missing");
    }
    if (response.status === 403) throw new ExpiredUrlError();
    if (!response.ok || response.body === null) throw new FileError("network");
    const total = getTotalBytes(response);
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let size = 0;
    const reader = response.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.length;
      onProgress?.(total === null ? null : Math.min(1, size / total));
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    return bytes;
  } catch (error) {
    if (error instanceof FileError || error instanceof ExpiredUrlError) {
      throw error;
    }
    if (signal?.aborted) throw error;
    throw new FileError("network");
  }
}

function toFileError(error: unknown): unknown {
  if (error instanceof ExpiredUrlError) return new FileError("network");
  if (!(error instanceof ApiError)) return error;
  return error.status === 404
    ? new FileError("missing")
    : new FileError("network", getErrorMessage(error));
}

/** Xin địa chỉ rồi đọc tệp. Địa chỉ hết hạn giữa chừng thì xin lại một lần. */
export async function loadDocumentFile(
  document: FileOwner,
  action: FileAction,
  signal?: AbortSignal,
  onProgress?: (progress: number | null) => void,
): Promise<{ bytes: Uint8Array<ArrayBuffer>; fileName: string }> {
  const load = async () => {
    const file = await getDocumentFile(document, action, signal);
    if (file === null) throw new FileError("missing");
    const bytes = await readDocumentFile(file.source, signal, onProgress);
    return { bytes, fileName: file.fileName };
  };
  try {
    return await load().catch((error: unknown) => {
      if (error instanceof ExpiredUrlError) return load();
      throw error;
    });
  } catch (error) {
    throw toFileError(error);
  }
}
