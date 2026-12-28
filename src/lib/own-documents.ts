import type { Contribution } from "@/lib/data";
import type { OwnDocument } from "./client-api";
import type { IsoDateTime, TakedownStatus } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Tệp bị từ chối được giữ 30 ngày. */
export const REJECTED_FILE_DAYS = 30;

/** Số ngày còn lại trước khi tệp bị từ chối bị xóa. 0 khi tệp không còn. */
export function getDaysUntilDeletion(
  {
    status,
    rejectedAt,
    hasFile,
  }: Pick<OwnDocument, "status" | "rejectedAt" | "hasFile">,
  now: IsoDateTime,
): number | null {
  if (status !== "rejected") return null;
  if (!hasFile || rejectedAt === null) return 0;
  const left =
    Date.parse(rejectedAt) + REJECTED_FILE_DAYS * DAY_MS - Date.parse(now);
  return Math.max(0, Math.ceil(left / DAY_MS));
}

/** Hồ sơ gỡ bỏ của một tài liệu, phần đủ để biết nên mở hồ sơ nào. */
export interface DisputeRef {
  id: string;
  documentId: string;
  status: TakedownStatus;
}

/** `disputes` xếp mới nhận đứng trước. */
export function toContribution(
  document: OwnDocument,
  disputes: readonly DisputeRef[],
  now: IsoDateTime,
): Contribution {
  // Yêu cầu không được chấp nhận thì người đăng không cần biết.
  const dispute = disputes.find(
    ({ documentId, status }) =>
      documentId === document.id && status !== "dismissed",
  );
  return {
    document,
    daysUntilDeletion: getDaysUntilDeletion(document, now),
    isDisputed: document.hasOpenTakedown,
    disputeId: dispute?.id ?? null,
  };
}
