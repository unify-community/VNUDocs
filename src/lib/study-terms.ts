import { toVietnamDate } from "./scoring";
import type { IsoDateTime } from "./types";

/** Năm học mới bắt đầu từ tháng 9. */
const FIRST_MONTH = 9;
const YEARS_SHOWN = 5;

/** Các kỳ học chọn được khi gửi tài liệu, mới nhất đứng trước. */
export function listStudyTerms(now: IsoDateTime): string[] {
  const { year, month } = toVietnamDate(now);
  const startYear = month >= FIRST_MONTH ? year : year - 1;
  return Array.from({ length: YEARS_SHOWN }, (_, index) => {
    const from = startYear - index;
    return [2, 1].map((term) => `Kỳ ${term}, ${from}-${from + 1}`);
  }).flat();
}
