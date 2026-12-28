import { formatDate, stripSamplePrefix } from "./format";
import { documentTypeLabels, reportReasonLabels } from "./labels";
import {
  getCurrentDeadline,
  getCounterDeadlineOf,
  getRemaining,
  isAuthorityCase,
  type TakedownRecord,
} from "./takedown";
import type { Document, IsoDateTime, Report } from "./types";

/** Còn từ 3 ngày trở xuống thì tính là sắp tới hạn. */
const NEAR_DEADLINE_MS = 3 * 24 * 60 * 60 * 1000;

type CaseRecord = TakedownRecord & { id: string };

export type QueueTone = "overdue" | "urgent" | "near" | "waiting";

export interface QueueItem {
  id: string;
  tone: QueueTone;
  /** Chữ nói rõ mức gấp, không chỉ dựa vào màu. */
  label: string;
  title: string;
  detail: string;
  href: string;
  action: string;
}

export const isOpenCase = ({
  resolvedAt,
}: Pick<TakedownRecord, "resolvedAt">) => resolvedAt === null;

export function getCaseUrgency(
  record: TakedownRecord,
  now: IsoDateTime,
): { tone: QueueTone; label: string } | null {
  if (!isOpenCase(record)) return null;
  const deadline = getCurrentDeadline(record);
  if (deadline === null) {
    // Khẩn cấp không có hạn theo giờ: chính sách yêu cầu làm ngay.
    return record.status === "received"
      ? { tone: "urgent", label: "Xử lý ngay" }
      : { tone: "near", label: "Chờ quyết định" };
  }
  const { isOverdue, label } = getRemaining(deadline, now);
  if (isOverdue) return { tone: "overdue", label };
  const isNear = Date.parse(deadline) - Date.parse(now) <= NEAR_DEADLINE_MS;
  return { tone: isNear ? "near" : "waiting", label };
}

/** Việc cần làm tiếp của một hồ sơ đang mở. */
function getCaseTask(record: TakedownRecord, now: IsoDateTime): string {
  if (isAuthorityCase(record)) {
    return "Cơ quan nhà nước, cần kiểm tra và gỡ hẳn trong 24 giờ";
  }
  if (record.status === "received") {
    return record.track === "A"
      ? "Khẩn cấp, cần kiểm tra và ẩn ngay"
      : "Bản quyền, cần kiểm tra hồ sơ và tạm ẩn";
  }
  if (record.status === "countered") {
    const deadline = getCounterDeadlineOf(record);
    return deadline !== null && Date.parse(now) > Date.parse(deadline)
      ? "Đã có phản đối, cần khôi phục hoặc gỡ hẳn kèm lý do"
      : "Đã có phản đối, hợp lệ thì khôi phục";
  }
  if (record.track === "A") return "Khẩn cấp, đã ẩn, cần gỡ hẳn hoặc khôi phục";
  return getCaseUrgency(record, now)?.tone === "overdue"
    ? "Hết hạn phản đối, gỡ hẳn được"
    : "Bản quyền, đang chờ người đăng phản đối";
}

const toneOrder: Record<QueueTone, number> = {
  overdue: 0,
  urgent: 1,
  near: 2,
  waiting: 5,
};
const REPORT_ORDER = 3;
const DOCUMENT_ORDER = 4;

const byTime = (a: IsoDateTime, b: IsoDateTime) =>
  Date.parse(a) - Date.parse(b);

/** So hai hồ sơ: gấp hơn đứng trước, hồ sơ đã đóng ở cuối, mới đóng trước. */
export function compareCases(
  a: TakedownRecord,
  b: TakedownRecord,
  now: IsoDateTime,
): number {
  const toneA = getCaseUrgency(a, now)?.tone;
  const toneB = getCaseUrgency(b, now)?.tone;
  if (toneA === undefined || toneB === undefined) {
    if (toneA !== toneB) return toneA === undefined ? 1 : -1;
    return byTime(b.receivedAt, a.receivedAt);
  }
  return (
    toneOrder[toneA] - toneOrder[toneB] ||
    byTime(
      getCurrentDeadline(a) ?? a.receivedAt,
      getCurrentDeadline(b) ?? b.receivedAt,
    )
  );
}

/**
 * Việc đang chờ, gấp nhất đứng trước: quá hạn, khẩn cấp, sắp tới hạn, báo cáo,
 * tài liệu chờ duyệt, rồi hồ sơ còn lâu mới tới hạn. Báo cáo và tài liệu không
 * có hạn theo chính sách, nên chỉ ghi ngày gửi.
 */
export function buildQueue(
  {
    documents,
    cases,
    reports,
    getTitle,
  }: {
    /** Tài liệu chờ duyệt. */
    documents: readonly Pick<
      Document,
      "id" | "title" | "type" | "uploadedAt"
    >[];
    cases: readonly CaseRecord[];
    /** Báo cáo đang mở. */
    reports: readonly Pick<
      Report,
      "id" | "documentId" | "reason" | "createdAt"
    >[];
    getTitle: (documentId: string) => string;
  },
  now: IsoDateTime,
): QueueItem[] {
  const sorted = cases
    .filter(isOpenCase)
    .toSorted((a, b) => compareCases(a, b, now));
  const caseItems = sorted.flatMap((record) => {
    const urgency = getCaseUrgency(record, now);
    if (urgency === null) return [];
    const item: QueueItem = {
      id: record.id,
      ...urgency,
      title: getTitle(record.documentId),
      detail: getCaseTask(record, now),
      href: `/admin/takedown?case=${encodeURIComponent(record.id)}`,
      action: "Xem hồ sơ",
    };
    return [{ order: toneOrder[urgency.tone], item }];
  });
  const reportItems = reports
    .toSorted((a, b) => byTime(a.createdAt, b.createdAt))
    .map((report) => ({
      order: REPORT_ORDER,
      item: {
        id: report.id,
        tone: "waiting",
        label: `Gửi ${formatDate(report.createdAt)}`,
        title: getTitle(report.documentId),
        detail: `Báo cáo: ${reportReasonLabels[report.reason]}`,
        href: `/admin/takedown?tab=reports&report=${encodeURIComponent(report.id)}`,
        action: "Xem báo cáo",
      } satisfies QueueItem,
    }));
  const documentItems = documents
    .toSorted((a, b) => byTime(a.uploadedAt, b.uploadedAt))
    .map((document) => ({
      order: DOCUMENT_ORDER,
      item: {
        id: document.id,
        tone: "waiting",
        label: `Gửi ${formatDate(document.uploadedAt)}`,
        title: stripSamplePrefix(document.title),
        detail: `Chờ duyệt: ${documentTypeLabels[document.type]}`,
        href: `/admin/moderation?document=${encodeURIComponent(document.id)}`,
        action: "Duyệt",
      } satisfies QueueItem,
    }));
  // Sắp xếp ổn định nên thứ tự trong từng nhóm được giữ.
  return [...caseItems, ...reportItems, ...documentItems]
    .toSorted((a, b) => a.order - b.order)
    .map(({ item }) => item);
}
