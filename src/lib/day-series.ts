import type { IsoDateTime } from "./types";

const DAY = 86_400_000;
const VIETNAM_OFFSET = 7 * 3_600_000;

/** Ngày theo giờ Việt Nam, dạng 2026-12-30. */
export const toVietnamDay = (time: number) =>
  new Date(time + VIETNAM_OFFSET).toISOString().slice(0, 10);

/** `count` ngày liên tiếp, kết thúc ở hôm nay. */
export function getLastDays(count: number, now: IsoDateTime): string[] {
  const end = Date.parse(now);
  return Array.from({ length: count }, (_, index) =>
    toVietnamDay(end - (count - 1 - index) * DAY),
  );
}

/** "2026-12-30" thành "30/12". */
export const formatDay = (day: string) =>
  `${day.slice(8, 10)}/${day.slice(5, 7)}`;
