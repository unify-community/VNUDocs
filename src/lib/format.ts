import type { IsoDateTime } from "./types";

const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
});

/** Ngày theo giờ Việt Nam, ví dụ "04/06/2026". */
export function formatDate(value: IsoDateTime): string {
  return dateFormat.format(new Date(value));
}

const timeFormat = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Ho_Chi_Minh",
});

/** Ngày giờ Việt Nam, ví dụ "15/06/2027, 09:00". */
export function formatDateTime(value: IsoDateTime): string {
  return `${formatDate(value)}, ${timeFormat.format(new Date(value))}`;
}

const sizeFormat = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
const KILOBYTE = 1024;
const MEGABYTE = KILOBYTE ** 2;
const GIGABYTE = KILOBYTE ** 3;

/** "14 KB", "2,1 MB" hoặc "8,4 GB". */
export function formatFileSize(bytes: number): string {
  // Làm tròn trước khi so, để không ra "1.024 KB".
  const kilobytes = Math.max(1, Math.round(bytes / KILOBYTE));
  if (bytes >= GIGABYTE) return `${sizeFormat.format(bytes / GIGABYTE)} GB`;
  return kilobytes < KILOBYTE
    ? `${kilobytes} KB`
    : `${sizeFormat.format(bytes / MEGABYTE)} MB`;
}

/** "năm 1 hoặc năm 2". */
export function joinWithOr(items: readonly string[]): string {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} hoặc ${items.at(-1)}`;
}

/** Bỏ tiền tố "[Mẫu]" ở nơi đã ghi chung một lần "Dữ liệu mẫu". */
export function stripSamplePrefix(title: string): string {
  return title.replace(/^\[Mẫu\]\s*/, "");
}
