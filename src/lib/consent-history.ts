import { formatDate } from "./format";
import type { ConsentLog } from "./types";

export interface ConsentEntry extends Pick<
  ConsentLog,
  "id" | "docType" | "action" | "version"
> {
  date: string;
  /** Số tài liệu trong dòng này, 0 khi không gắn với tài liệu nào. */
  documentCount: number;
}

/** Gộp các dòng giống nhau trong cùng một ngày, giữ nguyên thứ tự. */
export function groupConsentLogs(logs: readonly ConsentLog[]): ConsentEntry[] {
  const entries = new Map<string, ConsentEntry>();
  for (const { id, docType, action, version, createdAt, documentId } of logs) {
    const date = formatDate(createdAt);
    const added = documentId === null ? 0 : 1;
    // Dòng không gắn với tài liệu là một lần đồng ý riêng, không gộp.
    const key =
      documentId === null ? id : [docType, action, version, date].join("|");
    const entry = entries.get(key);
    if (entry === undefined) {
      entries.set(key, {
        id,
        docType,
        action,
        version,
        date,
        documentCount: added,
      });
    } else {
      entry.documentCount += added;
    }
  }
  return [...entries.values()];
}
