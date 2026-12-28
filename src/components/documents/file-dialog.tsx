"use client";

import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { VStack } from "@astryxdesign/core/VStack";
import { stripSamplePrefix } from "@/lib/format";
import { DocumentViewer } from "./document-viewer";
import type { DownloadableDocument } from "./download-button";

/** Xem tệp ngay trên trang đang mở, cho tài liệu chưa có trang công khai. */
export function FileDialog({
  document,
  isOpen,
  onClose,
}: {
  /** null khi chưa mở tệp nào. */
  document: DownloadableDocument | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(nextIsOpen) => {
        if (!nextIsOpen) onClose();
      }}
      width={960}
      maxHeight="var(--card-height)"
      padding={6}
      className="glass glass-dense floating-card"
    >
      <VStack gap={5}>
        <DialogHeader
          title={document === null ? "" : stripSamplePrefix(document.title)}
          onOpenChange={onClose}
        />
        {document !== null && isOpen && (
          <DocumentViewer key={document.id} document={document} />
        )}
      </VStack>
    </Dialog>
  );
}
