import type { DocumentType } from "./types";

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
  "type",
  "course",
  "title",
  "hasRights",
  "followsRules",
] as const;
export type SubmissionField = (typeof submissionFields)[number];

const titlePrefixes = {
  exam: "Đề thi",
  slide: "Slide bài giảng",
  lab: "Bài thực hành",
  note: "Ghi chú",
} satisfies Record<DocumentType, string>;

export function suggestedTitle(
  type: DocumentType | null,
  courseName: string | undefined,
  term: string | null,
) {
  if (!type || !courseName) return "";
  const suffix = term ? " – " + term : "";
  const base = titlePrefixes[type] + " " + courseName.trim();
  return (
    Array.from(base)
      .slice(0, TITLE_MAX - Array.from(suffix).length)
      .join("")
      .trimEnd() + suffix
  );
}

export function getSubmissionErrors(
  { title, type, courseSlug, hasRights, followsRules }: SubmissionDraft,
  { hasFile }: { hasFile: boolean },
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
  if (!hasRights) {
    errors.hasRights = "Cần xác nhận bạn có quyền chia sẻ tài liệu này.";
  }
  if (!followsRules) {
    errors.followsRules = "Cần xác nhận tài liệu đúng quy tắc cộng đồng.";
  }
  return errors;
}
