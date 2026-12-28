/** Vì sao chưa xem được tệp. */
export type FileProblem =
  "network" | "missing" | "broken" | "password" | "unsupported";

export class FileError extends Error {
  constructor(readonly problem: FileProblem) {
    super(problem);
  }
}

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
export async function readDocumentFile(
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
    if (error instanceof FileError || signal?.aborted) throw error;
    throw new FileError("network");
  }
}
