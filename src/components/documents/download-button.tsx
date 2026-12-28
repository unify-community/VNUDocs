"use client";

import { useState } from "react";
import { Button, type ButtonProps } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";
import type { DocumentView } from "@/lib/data";
import { getDocumentFile } from "@/lib/document-file";
import { getDownloadName } from "@/lib/download-name";
import { stripSamplePrefix } from "@/lib/format";
import { saveFile } from "@/lib/save-file";
import { FileError, readDocumentFile } from "./read-document-file";

export type DownloadableDocument = Pick<
  DocumentView,
  "id" | "title" | "format"
>;

const mimeTypes = {
  pdf: "application/pdf",
  // Kiểu chữ thường làm vài trình duyệt mở tệp ra thay vì tải xuống.
  markdown: "application/octet-stream",
  code: "application/octet-stream",
} as const;

/** Nơi duy nhất xử lý tải xuống. */
function useDownload({ id, title, format }: DownloadableDocument) {
  const showToast = useToast();
  const [isDownloading, setIsDownloading] = useState(false);

  const download = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const file = getDocumentFile({ id, format });
      if (file === null) throw new FileError("missing");
      const bytes = await readDocumentFile(file.source);
      saveFile(
        new Blob([bytes], { type: mimeTypes[format] }),
        getDownloadName(title, file.fileName),
      );
    } catch (error) {
      const isMissing =
        error instanceof FileError && error.problem === "missing";
      showToast({
        type: "error",
        body: isMissing
          ? "Không tìm thấy tệp của tài liệu này."
          : "Chưa tải được tệp. Kiểm tra kết nối mạng rồi bấm Tải xuống lần nữa.",
        uniqueID: `download-${id}`,
      });
    } finally {
      setIsDownloading(false);
    }
  };
  return { download, isDownloading };
}

export function DownloadButton({
  document,
  courseName,
  variant,
  className = "px-5",
}: Pick<ButtonProps, "variant" | "className"> & {
  document: DownloadableDocument;
  /** Danh sách nhiều môn có tài liệu trùng tên, nên nhãn nút đọc thêm tên môn. */
  courseName?: string;
}) {
  const { download, isDownloading } = useDownload(document);
  const name = stripSamplePrefix(document.title);
  return (
    <Button
      size="lg"
      variant={variant}
      label="Tải xuống"
      className={className}
      aria-label={`Tải xuống ${name}${courseName ? `, môn ${courseName}` : ""}`}
      isLoading={isDownloading}
      onClick={() => void download()}
    />
  );
}
