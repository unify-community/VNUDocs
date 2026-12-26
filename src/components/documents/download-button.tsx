"use client";

import { Button } from "@astryxdesign/core/Button";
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
  document,
}: {
  document: Pick<DocumentView, "id" | "title">;
}) {
  const download = useDownload();
  return (
    <Button
      size="lg"
      label="Tải xuống"
      className="px-5"
      aria-label={`Tải xuống ${stripSamplePrefix(document.title)}`}
      onClick={() => download(document.id)}
    />
  );
}
