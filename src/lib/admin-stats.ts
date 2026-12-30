import type {
  DocumentStatus,
  DocumentType,
  IsoDateTime,
  School,
} from "./types";

/** Số tuần trên biểu đồ quản trị, tính cả tuần này. */
export const STATS_WEEKS = 12;

/** Số ngày trên biểu đồ người truy cập, tính cả hôm nay. */
export const VISIT_DAYS = 30;

export interface VisitDay {
  day: string;
  members: number;
  guests: number;
}

export interface StatsWeek {
  /** Thứ hai đầu tuần theo giờ Việt Nam, dạng 2026-12-28. */
  start: string;
  /** Tài liệu đang hiện mà đã duyệt trước khi hết tuần. */
  total: number;
  submitted: number;
  members: number;
}

export interface AdminStats {
  documents: number;
  downloads: number;
  members: number;
  /** Số môn đã có tài liệu đang hiện. */
  courses: number;
  storageBytes: number;
  storageLimit: number;
  weeks: StatsWeek[];
  /** Chỉ có những ngày có người ghé, theo giờ Việt Nam. */
  visits: VisitDay[];
  /** Ngày bắt đầu đếm người truy cập, null khi chưa đếm được ai. */
  visitsSince: string | null;
  statuses: { status: DocumentStatus; count: number }[];
  types: { type: DocumentType; count: number }[];
  schools: { school: School; count: number }[];
  /** Chỉ tài liệu đã có lượt tải, nhiều nhất đứng trước. */
  top: { id: string; title: string; downloads: number }[];
}

const DAY = 86_400_000;
const VIETNAM_OFFSET = 7 * 3_600_000;

/** Việt Nam không đổi giờ mùa nên cộng thẳng 7 tiếng. Ngày 0 là thứ năm. */
function getWeekIndex(value: IsoDateTime): number {
  const day = Math.floor((Date.parse(value) + VIETNAM_OFFSET) / DAY);
  return Math.floor((day + 3) / 7);
}

const toWeekStart = (index: number) =>
  new Date((index * 7 - 3) * DAY).toISOString().slice(0, 10);

/** Đếm theo tuần từ các mốc thời gian, dùng cho dữ liệu mẫu. */
export function buildWeeks(
  times: Record<"published" | "submitted" | "members", readonly IsoDateTime[]>,
  now: IsoDateTime,
): StatsWeek[] {
  const last = getWeekIndex(now);
  const published = times.published.map(getWeekIndex);
  const submitted = times.submitted.map(getWeekIndex);
  const members = times.members.map(getWeekIndex);
  return Array.from({ length: STATS_WEEKS }, (_, position) => {
    const index = last - STATS_WEEKS + 1 + position;
    const isThisWeek = (week: number) => week === index;
    return {
      start: toWeekStart(index),
      total: published.filter((week) => week <= index).length,
      submitted: submitted.filter(isThisWeek).length,
      members: members.filter(isThisWeek).length,
    };
  });
}

/** Mốc cao nhất của trục, là số tròn và chia đôi vẫn là số nguyên. */
export function getAxisMax(values: readonly number[]): number {
  const highest = Math.max(2, ...values);
  const power = 10 ** Math.floor(Math.log10(highest));
  const steps =
    power === 1 ? [2, 4, 6, 8, 10] : [1, 1.2, 1.6, 2, 3, 4, 5, 6, 8, 10];
  const step = steps.find((item) => item * power >= highest);
  return (step ?? 10) * power;
}
