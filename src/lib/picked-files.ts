import type { DocumentFile } from "./document-file";
import type { Document } from "./types";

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

export const getPickedFile = (id: Document["id"]) => pickedFiles.get(id);
