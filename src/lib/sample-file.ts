import type { DocumentFile } from "./document-file";
import { getPickedFile } from "./picked-files";
import type { Document, DocumentFormat } from "./types";

/** Tài liệu mẫu cùng định dạng dùng chung một tệp. */
const sampleFiles: Record<DocumentFormat, string> = {
  pdf: "tai-lieu-mau.pdf",
  markdown: "tai-lieu-mau.md",
  code: "tai-lieu-mau.cpp",
};
const SAMPLE_ID = /^tai-lieu-mau-\d+$/;

/** Tệp ở chế độ mẫu: tệp vừa chọn trong tab này hoặc tệp mẫu. */
export function getSampleFile({
  id,
  format,
}: Pick<Document, "id" | "format">): DocumentFile | null {
  const picked = getPickedFile(id);
  if (picked !== undefined) return picked;
  if (!SAMPLE_ID.test(id)) return null;
  const fileName = sampleFiles[format];
  return { source: `/samples/${fileName}`, fileName };
}
