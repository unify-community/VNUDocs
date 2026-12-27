"use client";

import { Button, type ButtonProps } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";
import type { DocumentView } from "@/lib/data";
import { stripSamplePrefix } from "@/lib/format";

/** Nơi duy nhất xử lý tải xuống. Khi có API thì mở tệp của `documentId` ở đây. */
function useDownload() {
  const showToast = useToast();
  return (documentId: DocumentView["id"]) => {
    showToast({
      body: "Đây là tài liệu mẫu, chưa có tệp để tải.",
      uniqueID: `download-${documentId}`,
    });
  };
}

export function DownloadButton({
  document: { id, title },
  courseName,
  variant,
  className = "px-5",
}: Pick<ButtonProps, "variant" | "className"> & {
  document: Pick<DocumentView, "id" | "title">;
  /** Danh sách nhiều môn có tài liệu trùng tên, nên nhãn nút đọc thêm tên môn. */
  courseName?: string;
}) {
  const download = useDownload();
  const name = stripSamplePrefix(title);
  return (
    <Button
      size="lg"
      variant={variant}
      label="Tải xuống"
      className={className}
      aria-label={`Tải xuống ${name}${courseName ? `, môn ${courseName}` : ""}`}
      onClick={() => download(id)}
    />
  );
}
