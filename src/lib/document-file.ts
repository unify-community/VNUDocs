import type { Document, DocumentFormat } from "./types";

/** Nguồn tệp của một tài liệu: địa chỉ trên máy chủ hoặc tệp đang có trong máy. */
export interface DocumentFile {
  source: string | Blob;
  /** Tên tệp gốc, dùng để biết đuôi tệp và ngôn ngữ của code. */
  fileName: string;
}

/** Tài liệu mẫu cùng định dạng dùng chung một tệp. */
const sampleFiles: Record<DocumentFormat, string> = {
  pdf: "tai-lieu-mau.pdf",
  markdown: "tai-lieu-mau.md",
  code: "tai-lieu-mau.cpp",
};
const SAMPLE_ID = /^tai-lieu-mau-\d+$/;

/** Tệp vừa chọn ở /upload. Chỉ nằm trong bộ nhớ của tab, tải lại trang là mất. */
const pickedFiles = new Map<Document["id"], DocumentFile>();

export function keepPickedFile(
  id: Document["id"],
  source: Blob,
  fileName: string,
) {
  pickedFiles.set(id, { source, fileName });
}

export function dropPickedFile(id: Document["id"]) {
  pickedFiles.delete(id);
}

/**
 * Nơi duy nhất trả nguồn tệp của tài liệu, cho cả trình xem và nút tải xuống.
 * Khi có API thì trả địa chỉ tệp trên máy chủ ở đây. null khi không có tệp.
 */
export function getDocumentFile({
  id,
  format,
}: Pick<Document, "id" | "format">): DocumentFile | null {
  const picked = pickedFiles.get(id);
  if (picked !== undefined) return picked;
  if (!SAMPLE_ID.test(id)) return null;
  const fileName = sampleFiles[format];
  return { source: `/samples/${fileName}`, fileName };
}
