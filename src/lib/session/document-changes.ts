import { MOCK_NOW } from "@/lib/data/mock/now";
import type { TakedownRecord } from "@/lib/takedown";
import type { Document, IsoDateTime } from "@/lib/types";
import { createRecordStore, type StoredRecord } from "./browser-store";
import { useTakedownRecords } from "./takedown-store";

/** Kết quả duyệt bài. */
interface ModerationRecord {
  status: "published" | "rejected";
  at: IsoDateTime;
  /** Người đăng đọc được lý do này ở /library. */
  reason: string | null;
}

function isModeration(value: unknown): value is ModerationRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<keyof ModerationRecord, unknown>;
  return (
    (record.status === "published" || record.status === "rejected") &&
    typeof record.at === "string" &&
    (record.reason === null || typeof record.reason === "string")
  );
}

const moderationStore = createRecordStore(
  "vnudocs:mock-moderation",
  isModeration,
);

export const approveDocument = (id: string) =>
  moderationStore.setItem(id, {
    status: "published",
    at: MOCK_NOW,
    reason: null,
  });

export const rejectDocument = (id: string, reason: string) =>
  moderationStore.setItem(id, { status: "rejected", at: MOCK_NOW, reason });

/** Gửi lại thì kết quả duyệt lần trước không còn hiệu lực. */
export const clearModeration = (id: string) =>
  moderationStore.removeItems((key) => key === id);

const statusByTakedown = {
  received: null,
  hidden: "hidden",
  countered: "hidden",
  restored: "published",
  removed: "removed",
  dismissed: null,
} as const;

export function applyDocumentChanges<T extends Document>(
  document: T,
  moderation: StoredRecord<ModerationRecord>,
  takedowns: StoredRecord<Pick<TakedownRecord, "documentId" | "status">>,
): T {
  let next = document;
  const decision = moderation[document.id];
  if (decision !== undefined) {
    const { status, at, reason } = decision;
    next = {
      ...next,
      status,
      approvedAt: status === "published" ? at : null,
      rejectedAt: status === "rejected" ? at : null,
      rejectionReason: reason,
    };
  }
  for (const { documentId, status } of Object.values(takedowns)) {
    const changed = statusByTakedown[status];
    if (documentId === document.id && changed !== null) {
      next = { ...next, status: changed };
    }
  }
  return next;
}

/** Trạng thái tài liệu sau các việc quản trị đã làm trong trình duyệt này. */
export function useDocumentChanges() {
  const moderation = moderationStore.useValue();
  const takedowns = useTakedownRecords();
  return <T extends Document>(document: T) =>
    applyDocumentChanges(document, moderation, takedowns);
}
