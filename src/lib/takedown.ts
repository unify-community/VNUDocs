import type { IsoDateTime, TakedownRequest } from "./types";

/** Lý do ẩn khi người đăng xóa tài khoản lúc bài còn hồ sơ mở. */
export const ORPHAN_REASON = "Tài khoản người đăng đã xóa khi đang tranh chấp";

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
/** Việt Nam luôn là UTC+7, không đổi giờ mùa hè. */
const VIETNAM_OFFSET_MS = 7 * HOUR_MS;

const AUTHORITY_HOURS = 24;
const HIDE_HOURS = 72;
const RESTORE_HOURS = 72;
const COUNTER_WORKING_DAYS = 10;

/**
 * Ngày nghỉ lễ rơi vào ngày trong tuần, theo giờ Việt Nam. Tết và Quốc khánh
 * theo Thông báo 11483/TB-BNV. Cuối mỗi năm phải thêm lịch của năm sau, nếu
 * không hạn phản đối bị tính ngắn hơn.
 */
export const publicHolidays: readonly string[] = [
  "2027-01-01",
  // Tết Đinh Mùi, gồm hai ngày nghỉ bù.
  "2027-02-04",
  "2027-02-05",
  "2027-02-08",
  "2027-02-09",
  "2027-02-10",
  // Giỗ Tổ Hùng Vương.
  "2027-04-16",
  "2027-04-30",
  // Nghỉ bù ngày 1/5 rơi vào thứ Bảy.
  "2027-05-03",
  "2027-07-27",
  "2027-09-02",
  "2027-09-03",
  // Ngày Văn hóa Việt Nam.
  "2027-11-24",
];

/** Giờ Việt Nam, không có phần lẻ của giây. */
function toVietnamIso(timestamp: number): IsoDateTime {
  const local = new Date(timestamp + VIETNAM_OFFSET_MS).toISOString();
  return `${local.slice(0, 19)}+07:00`;
}

const addHours = (value: IsoDateTime, hours: number) =>
  toVietnamIso(Date.parse(value) + hours * HOUR_MS);

/** Yêu cầu của cơ quan nhà nước: xử lý trong 24 giờ từ lúc nhận. */
export const getAuthorityDeadline = (receivedAt: IsoDateTime) =>
  addHours(receivedAt, AUTHORITY_HOURS);

/** Hồ sơ bản quyền: tạm ẩn trong 72 giờ từ lúc nhận. */
export const getHideDeadline = (receivedAt: IsoDateTime) =>
  addHours(receivedAt, HIDE_HOURS);

/** Có phản đối hợp lệ: khôi phục trong 72 giờ từ lúc nhận phản đối. */
export const getRestoreDeadline = (submittedAt: IsoDateTime) =>
  addHours(submittedAt, RESTORE_HOURS);

/**
 * Hạn phản đối: hết ngày làm việc thứ 10 sau ngày tạm ẩn, lúc 23:59:59 giờ Việt
 * Nam. Ngày tạm ẩn không được tính.
 */
export function getCounterDeadline(
  hiddenAt: IsoDateTime,
  holidays: readonly string[] = publicHolidays,
): IsoDateTime {
  let day = new Date(Date.parse(hiddenAt) + VIETNAM_OFFSET_MS);
  let remaining = COUNTER_WORKING_DAYS;
  while (remaining > 0) {
    day = new Date(day.getTime() + DAY_MS);
    const isWeekend = day.getUTCDay() === 0 || day.getUTCDay() === 6;
    const isHoliday = holidays.includes(day.toISOString().slice(0, 10));
    if (!isWeekend && !isHoliday) remaining -= 1;
  }
  return `${day.toISOString().slice(0, 10)}T23:59:59+07:00`;
}

export interface Remaining {
  isOverdue: boolean;
  /** "Còn 10 ngày", "Còn 5 giờ" hoặc "Quá hạn 2 ngày". */
  label: string;
}

function formatDuration(milliseconds: number): string {
  // Dưới hai ngày thì nói theo giờ, vì "1 ngày" có thể là gần 48 giờ.
  if (milliseconds >= 2 * DAY_MS) {
    return `${Math.floor(milliseconds / DAY_MS)} ngày`;
  }
  if (milliseconds >= HOUR_MS) {
    return `${Math.floor(milliseconds / HOUR_MS)} giờ`;
  }
  return `${Math.max(1, Math.ceil(milliseconds / MINUTE_MS))} phút`;
}

/** Đúng thời điểm hết hạn vẫn còn hạn. */
export function getRemaining(
  deadline: IsoDateTime,
  now: IsoDateTime,
): Remaining {
  const left = Date.parse(deadline) - Date.parse(now);
  const isOverdue = left < 0;
  return {
    isOverdue,
    label: `${isOverdue ? "Quá hạn" : "Còn"} ${formatDuration(Math.abs(left))}`,
  };
}

/**
 * Yêu cầu của cơ quan nhà nước (mục 4.1 của chính sách): gỡ hẳn ngay sau khi
 * kiểm tra, không tạm ẩn chờ phản đối, kể cả hồ sơ bản quyền.
 */
export const isAuthorityCase = ({
  requesterType,
}: Pick<TakedownRequest, "requesterType">) => requesterType === "authority";

/** Hạn xử lý ghi lúc nhận. null với việc khẩn cấp: chính sách yêu cầu làm ngay. */
export function getReceivedDeadline({
  track,
  requesterType,
  receivedAt,
}: Pick<TakedownRequest, "track" | "requesterType" | "receivedAt">) {
  if (requesterType === "authority") return getAuthorityDeadline(receivedAt);
  return track === "B" ? getHideDeadline(receivedAt) : null;
}

/**
 * Phần của hồ sơ quyết định việc được làm và hạn của việc đó. Không có thông
 * tin cá nhân, nên bản xem thử lưu được trong trình duyệt.
 */
export interface TakedownRecord extends Pick<
  TakedownRequest,
  | "documentId"
  | "track"
  | "requesterType"
  | "status"
  | "receivedAt"
  | "hiddenAt"
  | "counterDeadlineAt"
  | "resolvedAt"
> {
  /** Hạn xử lý ghi lúc nhận. */
  dueAt: IsoDateTime | null;
  /** Lúc người đăng gửi phản đối, null khi chưa có. */
  counteredAt: IsoDateTime | null;
  /** Vì sao phản đối không được chấp nhận, chỉ có khi gỡ hẳn sau phản đối. */
  counterRejection: string | null;
}

/** Hồ sơ máy chủ trả về, đổi sang phần dùng để tính hạn và việc làm được. */
export function toTakedownRecord(
  request: Omit<TakedownRequest, "requester" | "reason" | "evidence"> & {
    resolutionNote?: string | null;
  },
): TakedownRecord {
  const { status, counterNotice, resolutionNote = null } = request;
  return {
    documentId: request.documentId,
    track: request.track,
    requesterType: request.requesterType,
    status,
    receivedAt: request.receivedAt,
    dueAt: getReceivedDeadline(request),
    hiddenAt: request.hiddenAt,
    counterDeadlineAt: request.counterDeadlineAt,
    counteredAt: counterNotice?.submittedAt ?? null,
    counterRejection:
      status === "removed" && counterNotice !== null ? resolutionNote : null,
    resolvedAt: request.resolvedAt,
  };
}

/** Hạn đã ghi trong hồ sơ được ưu tiên, chưa ghi thì tính từ lúc tạm ẩn. */
export function getCounterDeadlineOf({
  track,
  requesterType,
  hiddenAt,
  counterDeadlineAt,
}: Pick<
  TakedownRecord,
  "track" | "requesterType" | "hiddenAt" | "counterDeadlineAt"
>) {
  if (track !== "B" || isAuthorityCase({ requesterType })) return null;
  if (counterDeadlineAt !== null) return counterDeadlineAt;
  return hiddenAt === null ? null : getCounterDeadline(hiddenAt);
}

/** Hạn của việc đang chờ, null khi không có hạn hoặc hồ sơ đã đóng. */
export function getCurrentDeadline(record: TakedownRecord): IsoDateTime | null {
  const { status, dueAt, counteredAt } = record;
  if (status === "received") return dueAt;
  if (status === "hidden") {
    return isAuthorityCase(record) ? dueAt : getCounterDeadlineOf(record);
  }
  if (status === "countered" && counteredAt !== null) {
    return getRestoreDeadline(counteredAt);
  }
  return null;
}

export type TakedownAction = "hide" | "dismiss" | "restore" | "remove";

export interface AllowedAction {
  action: TakedownAction;
  /** Hiện nút nhưng chưa bấm được vì còn hạn phản đối. */
  isLocked: boolean;
}

function isCounterOpen(record: TakedownRecord, now: IsoDateTime): boolean {
  const deadline = getCounterDeadlineOf(record);
  return deadline !== null && Date.parse(now) <= Date.parse(deadline);
}

/** Việc quản trị viên làm được ở trạng thái hiện tại, việc chính đứng trước. */
export function getAllowedActions(
  record: TakedownRecord,
  now: IsoDateTime,
): AllowedAction[] {
  const allow = (action: TakedownAction, isLocked = false) => ({
    action,
    isLocked,
  });
  const isAuthority = isAuthorityCase(record);
  if (record.status === "received") {
    return [allow(isAuthority ? "remove" : "hide"), allow("dismiss")];
  }
  if (record.status === "countered") {
    return [allow("restore"), allow("remove", isCounterOpen(record, now))];
  }
  if (record.status !== "hidden") return [];
  if (record.track === "A" || isAuthority) {
    return [allow("remove"), allow("restore")];
  }
  return [allow("remove", isCounterOpen(record, now))];
}

/** Gỡ hẳn dù đã có phản đối thì phải nói vì sao phản đối không hợp lệ. */
export const needsRejectionReason = (
  { status }: Pick<TakedownRecord, "status">,
  action: TakedownAction,
) => status === "countered" && action === "remove";

/**
 * Người đăng chỉ phản đối được ở luồng B, khi đang tạm ẩn và còn hạn. Yêu cầu
 * của cơ quan nhà nước không có hạn phản đối nên không phản đối được.
 */
export const canCounter = (record: TakedownRecord, now: IsoDateTime) =>
  record.track === "B" &&
  record.status === "hidden" &&
  isCounterOpen(record, now);

const statusAfter = {
  hide: "hidden",
  dismiss: "dismissed",
  restore: "restored",
  remove: "removed",
} as const;

/** Hồ sơ sau một việc của quản trị viên, giữ nguyên khi việc đó không được phép. */
export function applyAction(
  record: TakedownRecord,
  action: TakedownAction,
  now: IsoDateTime,
  /** Bắt buộc khi gỡ hẳn một hồ sơ đã có phản đối. */
  reason = "",
): TakedownRecord {
  const isAllowed = getAllowedActions(record, now).some(
    (item) => item.action === action && !item.isLocked,
  );
  const needsReason = needsRejectionReason(record, action);
  const counterRejection = needsReason ? reason.trim() : null;
  if (!isAllowed || counterRejection === "") return record;
  const status = statusAfter[action];
  if (action !== "hide") {
    return { ...record, status, resolvedAt: now, counterRejection };
  }
  return {
    ...record,
    status,
    hiddenAt: now,
    counterDeadlineAt: record.track === "B" ? getCounterDeadline(now) : null,
  };
}

/** Hồ sơ sau khi người đăng gửi phản đối. */
export const applyCounter = (
  record: TakedownRecord,
  now: IsoDateTime,
): TakedownRecord =>
  canCounter(record, now)
    ? { ...record, status: "countered", counteredAt: now }
    : record;
