import type { ReportReason } from "./types";

export const REPORT_DETAILS_MAX = 500;

export interface ReportDraft {
  /** null khi chưa chọn lý do. */
  reason: ReportReason | null;
  details: string;
}

export interface ReportErrors {
  reason?: string;
  details?: string;
}

/** Chỉ "Lý do khác" mới bắt buộc mô tả. */
export function getReportErrors({
  reason,
  details,
}: ReportDraft): ReportErrors {
  const text = details.trim();
  const errors: ReportErrors = {};
  if (reason === null) errors.reason = "Chọn một lý do.";
  if (reason === "other" && text === "") {
    errors.details = "Mô tả vấn đề để ban quản trị biết cần xem gì.";
  } else if ([...text].length > REPORT_DETAILS_MAX) {
    errors.details = `Mô tả dài tối đa ${REPORT_DETAILS_MAX} ký tự.`;
  }
  return errors;
}
