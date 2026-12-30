import type { IsoDateTime } from "./types";

export const feedbackKinds = [
  "idea",
  "bug",
  "content",
  "security",
  "other",
] as const;
export type FeedbackKind = (typeof feedbackKinds)[number];

export const feedbackKindLabels: Record<FeedbackKind, string> = {
  idea: "Ý tưởng cho web",
  bug: "Lỗi khi dùng web",
  content: "Nội dung chưa đúng",
  security: "Vấn đề an ninh",
  other: "Việc khác",
};

export const feedbackStatuses = ["new", "read", "done"] as const;
export type FeedbackStatus = (typeof feedbackStatuses)[number];

export const feedbackStatusLabels: Record<FeedbackStatus, string> = {
  new: "Chưa đọc",
  read: "Đang xem",
  done: "Đã xong",
};

export const FEEDBACK_MIN = 10;
export const FEEDBACK_MAX = 2000;
export const FEEDBACK_NOTE_MAX = 1000;
export const FEEDBACK_IMAGES = 3;
export const FEEDBACK_IMAGE_BYTES = 5 * 1024 * 1024;

export interface FeedbackDraft {
  kind: FeedbackKind | null;
  message: string;
}

export function getFeedbackErrors({ kind, message }: FeedbackDraft): {
  kind?: string;
  message?: string;
} {
  const { length } = message.trim();
  return {
    ...(kind === null && { kind: "Chọn loại góp ý." }),
    ...(length < FEEDBACK_MIN && {
      message:
        length === 0
          ? "Viết nội dung góp ý."
          : `Viết thêm một chút, ít nhất ${FEEDBACK_MIN} ký tự.`,
    }),
  };
}

export interface AdminFeedback {
  id: string;
  kind: FeedbackKind;
  message: string;
  page: string | null;
  status: FeedbackStatus;
  note: string | null;
  createdAt: IsoDateTime;
  handledAt: IsoDateTime | null;
  handlerNickname: string | null;
  sender: { id: string; nickname: string | null; school: string | null };
  images: { id: string; url: string }[];
}

/** null là không lọc. */
export interface FeedbackFilter {
  status: FeedbackStatus | null;
  kind: FeedbackKind | null;
}

export interface FeedbackChange {
  status: FeedbackStatus;
  note: string;
}
