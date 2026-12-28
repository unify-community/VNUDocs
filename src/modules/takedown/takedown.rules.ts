import { Failure } from "@/lib/server/http";
import {
  canCounter,
  getAllowedActions,
  needsRejectionReason,
  type TakedownAction,
  type TakedownRecord,
} from "@/lib/takedown";
import type { takedowns } from "@/db/schema";

type TakedownRow = Pick<
  typeof takedowns.$inferSelect,
  | "documentId"
  | "track"
  | "requesterType"
  | "status"
  | "receivedAt"
  | "hiddenAt"
  | "counterDeadlineAt"
  | "counterNotice"
  | "resolvedAt"
>;

const toIso = (value: Date | null) => value?.toISOString() ?? null;

/** Đưa hồ sơ trong cơ sở dữ liệu về dạng mà luật chung của giao diện đọc. */
const toRecord = (row: TakedownRow): TakedownRecord => ({
  documentId: row.documentId,
  // Cột kiểu text, giá trị đã được kiểm tra lúc nhận hồ sơ.
  track: row.track as TakedownRecord["track"],
  requesterType: row.requesterType as TakedownRecord["requesterType"],
  status: row.status as TakedownRecord["status"],
  receivedAt: row.receivedAt.toISOString(),
  hiddenAt: toIso(row.hiddenAt),
  counterDeadlineAt: toIso(row.counterDeadlineAt),
  resolvedAt: toIso(row.resolvedAt),
  dueAt: null,
  counteredAt: row.counterNotice?.submittedAt ?? null,
  counterRejection: null,
});

/** Báo lỗi khi việc này chưa được phép, theo đúng luật ở trang quản trị. */
export function assertActionAllowed(
  row: TakedownRow,
  action: TakedownAction,
  note: string | undefined,
  now: Date,
) {
  const record = toRecord(row);
  const allowed = getAllowedActions(record, now.toISOString()).find(
    (item) => item.action === action,
  );
  if (allowed === undefined) throw new Failure(409, "TAKEDOWN_CONFLICT");
  if (allowed.isLocked) throw new Failure(409, "COUNTER_OPEN");
  if (needsRejectionReason(record, action) && !note?.trim())
    throw new Failure(400, "REJECTION_REASON_REQUIRED");
}

export function assertCounterOpen(row: TakedownRow, now: Date) {
  if (!canCounter(toRecord(row), now.toISOString()))
    throw new Failure(409, "COUNTER_CLOSED");
}
