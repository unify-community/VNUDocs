import { getDownloadUrl, getViewUrl } from "./client-api";
import type { Document } from "./types";

/** Nguồn tệp của một tài liệu: địa chỉ trên máy chủ hoặc tệp đang có trong máy. */
export interface DocumentFile {
  source: string | Blob;
  /** Dùng để biết đuôi tệp và ngôn ngữ của code. */
  fileName: string;
}

export interface FileOwner extends Pick<Document, "id" | "format"> {
  /** Đuôi tệp gốc, null với tài liệu mẫu. */
  extension: string | null;
}

/** Tải xuống được cộng một lượt tải, còn mở xem thì không. */
export type FileAction = "view" | "download";

/**
 * Nơi duy nhất trả nguồn tệp của tài liệu, cho cả trình xem và nút tải xuống.
 * Địa chỉ chỉ dùng được 60 giây nên phải gọi ngay lúc cần. null khi không có tệp.
 */
export async function getDocumentFile(
  document: FileOwner,
  action: FileAction,
  signal?: AbortSignal,
): Promise<DocumentFile | null> {
  if (
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_MOCK_SESSION === "true"
  ) {
    const { getSampleFile } = await import("./sample-file");
    return getSampleFile(document);
  }
  const { id, extension } = document;
  const { url } =
    action === "view" ? await getViewUrl(id, signal) : await getDownloadUrl(id);
  return { source: url, fileName: extension ? `${id}.${extension}` : id };
}
