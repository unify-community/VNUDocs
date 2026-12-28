import { MOCK_NOW } from "@/lib/data/mock/now";
import {
  takedownRequesterTypeLabels,
  takedownStatusLabels,
  takedownTrackLabels,
} from "@/lib/labels";
import {
  applyAction,
  applyCounter,
  getReceivedDeadline,
  type TakedownAction,
  type TakedownRecord,
} from "@/lib/takedown";
import type { Report, TakedownRequest } from "@/lib/types";
import { createRecordStore, type StoredRecord } from "./browser-store";

/** Trang mẫu lấy thời điểm này làm hiện tại. */
export const mockNow = MOCK_NOW;

const isKey = (labels: object, value: unknown) =>
  typeof value === "string" && Object.hasOwn(labels, value);
const isTime = (value: unknown) =>
  typeof value === "string" && !Number.isNaN(Date.parse(value));
const isTimeOrNull = (value: unknown) => value === null || isTime(value);

/** Bản ghi lưu trước đây chưa có tư cách bên yêu cầu và lý do bác phản đối. */
type SavedRecord = Omit<TakedownRecord, "requesterType" | "counterRejection"> &
  Partial<Pick<TakedownRecord, "requesterType" | "counterRejection">> & {
    /** Lúc ghi là đã báo cho các bên. */
    notifiedAt?: string | null;
  };

export function isTakedownRecord(value: unknown): value is SavedRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<keyof SavedRecord, unknown>;
  return (
    typeof record.documentId === "string" &&
    isKey(takedownTrackLabels, record.track) &&
    (record.requesterType === undefined ||
      isKey(takedownRequesterTypeLabels, record.requesterType)) &&
    (record.counterRejection === undefined ||
      record.counterRejection === null ||
      typeof record.counterRejection === "string") &&
    isKey(takedownStatusLabels, record.status) &&
    isTime(record.receivedAt) &&
    isTimeOrNull(record.dueAt) &&
    isTimeOrNull(record.hiddenAt) &&
    isTimeOrNull(record.counterDeadlineAt) &&
    isTimeOrNull(record.counteredAt) &&
    (record.notifiedAt === undefined || isTimeOrNull(record.notifiedAt)) &&
    isTimeOrNull(record.resolvedAt)
  );
}

/**
 * Hồ sơ mới gửi và hồ sơ mẫu đã đổi trạng thái, theo mã hồ sơ. Họ tên, số giấy
 * tờ, địa chỉ, điện thoại, email, nội dung và tệp chứng cứ không được lưu.
 */
const takedownStore = createRecordStore(
  "vnudocs:mock-takedowns",
  isTakedownRecord,
);

export const useTakedownRecords = takedownStore.useValue;

export interface TakedownCase extends TakedownRecord {
  id: string;
  /** null khi hồ sơ gửi trong trình duyệt này, vì nội dung không được lưu. */
  details: TakedownRequest | null;
  notifiedAt: string | null;
}

/** Chỉ lấy đúng các trường được phép lưu. */
const toRecord = ({
  documentId,
  track,
  requesterType = "other",
  status,
  receivedAt,
  dueAt,
  hiddenAt,
  counterDeadlineAt,
  counteredAt,
  counterRejection = null,
  resolvedAt,
}: SavedRecord | TakedownRecord): TakedownRecord => ({
  documentId,
  track,
  requesterType,
  status,
  receivedAt,
  dueAt,
  hiddenAt,
  counterDeadlineAt,
  counteredAt,
  counterRejection,
  resolvedAt,
});

/** Hồ sơ mẫu cộng với phần đã đổi trong trình duyệt này, mới nhận đứng trước. */
export function mergeCases(
  requests: readonly TakedownRequest[],
  records: StoredRecord<SavedRecord>,
): TakedownCase[] {
  const ids = new Set(requests.map(({ id }) => id));
  const existing = requests.map((details): TakedownCase => {
    const record = records[details.id] ?? {
      ...details,
      dueAt: getReceivedDeadline(details),
      counteredAt: details.counterNotice?.submittedAt ?? null,
    };
    const { requesterType } = details;
    return {
      ...toRecord({ requesterType, ...record }),
      id: details.id,
      details,
      notifiedAt: records[details.id]?.notifiedAt ?? null,
    };
  });
  const added = Object.entries(records)
    .filter(([id]) => !ids.has(id))
    .map(([id, record]): TakedownCase => ({
      ...toRecord(record),
      id,
      details: null,
      notifiedAt: record.notifiedAt ?? null,
    }));
  return [...added.toReversed(), ...existing].toSorted(
    (a, b) => Date.parse(b.receivedAt) - Date.parse(a.receivedAt),
  );
}

export function performAction(
  item: TakedownRecord & Pick<TakedownCase, "id" | "notifiedAt">,
  action: TakedownAction,
  reason?: string,
  isNotified = false,
) {
  takedownStore.setItem(item.id, {
    ...applyAction(toRecord(item), action, MOCK_NOW, reason),
    notifiedAt: isNotified ? MOCK_NOW : item.notifiedAt,
  });
}

export function sendCounter(item: TakedownCase) {
  takedownStore.setItem(item.id, {
    ...applyCounter(toRecord(item), MOCK_NOW),
    notifiedAt: item.notifiedAt,
  });
}

const receive = (
  id: string,
  request: Pick<TakedownRecord, "documentId" | "track" | "requesterType">,
) =>
  takedownStore.setItem(id, {
    documentId: request.documentId,
    track: request.track,
    requesterType: request.requesterType,
    status: "received",
    receivedAt: MOCK_NOW,
    dueAt: getReceivedDeadline({ ...request, receivedAt: MOCK_NOW }),
    hiddenAt: null,
    counterDeadlineAt: null,
    counteredAt: null,
    counterRejection: null,
    resolvedAt: null,
  });

/** Trả về mã hồ sơ. */
export function submitTakedown(request: Parameters<typeof receive>[1]): string {
  const id = `GB-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  receive(id, request);
  return id;
}

const URGENT_PREFIX = "KC-";

/** Hồ sơ khẩn cấp mở từ báo cáo mang luôn mã báo cáo, để tìm lại được lý do. */
export const getSourceReportId = (id: string) =>
  id.startsWith(URGENT_PREFIX) ? id.slice(URGENT_PREFIX.length) : null;

export function openUrgentCase({
  id,
  documentId,
}: Pick<Report, "id" | "documentId">): string {
  const caseId = `${URGENT_PREFIX}${id}`;
  receive(caseId, { documentId, track: "A", requesterType: "other" });
  return caseId;
}
