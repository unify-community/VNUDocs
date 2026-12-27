import type { DocumentType } from "./types";
import { needsEvidence } from "./upload-files";

export const TITLE_MAX = 120;

/** Phần chữ và lựa chọn của biểu mẫu, không gồm tệp. */
export interface SubmissionDraft {
  title: string;
  /** null khi chưa chọn. */
  type: DocumentType | null;
  courseSlug: string | null;
  studyTerm: string | null;
  /** Hai cam kết phải tick lại cho từng tài liệu. */
  hasRights: boolean;
  followsRules: boolean;
}

/** Đúng thứ tự trên trang, để đưa focus tới ô lỗi đầu tiên. */
export const submissionFields = [
  "file",
  "title",
  "type",
  "course",
  "evidence",
  "hasRights",
  "followsRules",
] as const;
export type SubmissionField = (typeof submissionFields)[number];

export function getSubmissionErrors(
  { title, type, courseSlug, hasRights, followsRules }: SubmissionDraft,
  { hasFile, hasEvidence }: { hasFile: boolean; hasEvidence: boolean },
): Partial<Record<SubmissionField, string>> {
  const errors: Partial<Record<SubmissionField, string>> = {};
  const length = [...title.trim()].length;
  if (!hasFile) errors.file = "Chọn tệp bạn muốn gửi.";
  if (length === 0) errors.title = "Đặt tên cho tài liệu.";
  else if (length > TITLE_MAX) {
    errors.title = `Tên dài tối đa ${TITLE_MAX} ký tự, đang có ${length}.`;
  }
  if (type === null) errors.type = "Chọn loại tài liệu.";
  if (courseSlug === null) {
    errors.course = "Chọn một môn trong danh sách gợi ý.";
  }
  if (needsEvidence(type) && !hasEvidence) {
    errors.evidence =
      "Thêm ảnh hoặc PDF cho thấy giảng viên hay trường đã cho phép chia sẻ công khai.";
  }
  if (!hasRights) {
    errors.hasRights = "Cần xác nhận bạn có quyền chia sẻ tài liệu này.";
  }
  if (!followsRules) {
    errors.followsRules = "Cần xác nhận tài liệu đúng quy tắc cộng đồng.";
  }
  return errors;
}
