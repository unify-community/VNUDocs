"use client";

import { useState } from "react";
import { Button, type ButtonProps } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";
import type { DocumentView } from "@/lib/data";
import { getDownloadName } from "@/lib/download-name";
import { stripSamplePrefix } from "@/lib/format";
import { saveFile } from "@/lib/save-file";
import { FileError, loadDocumentFile } from "./read-document-file";

export type DownloadableDocument = Pick<
  DocumentView,
  "id" | "title" | "format" | "extension"
>;

const mimeTypes = {
  pdf: "application/pdf",
  // Kiểu chữ thường làm vài trình duyệt mở tệp ra thay vì tải xuống.
  markdown: "application/octet-stream",
  code: "application/octet-stream",
} as const;

/** Nơi duy nhất xử lý tải xuống. */
function useDownload(document: DownloadableDocument) {
  const { id, title, format } = document;
  const showToast = useToast();
  const [isDownloading, setIsDownloading] = useState(false);

  const download = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const { bytes, fileName } = await loadDocumentFile(document, "download");
      saveFile(
        new Blob([bytes], { type: mimeTypes[format] }),
        getDownloadName(title, fileName),
      );
    } catch (error) {
      const isMissing =
        error instanceof FileError && error.problem === "missing";
      showToast({
        type: "error",
        body: isMissing
          ? "Không tìm thấy tệp của tài liệu này."
          : ((error instanceof FileError ? error.detail : undefined) ??
            "Chưa tải được tệp. Kiểm tra kết nối mạng rồi bấm Tải xuống lần nữa."),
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
