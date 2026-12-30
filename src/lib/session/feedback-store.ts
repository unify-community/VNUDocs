import type { AdminFeedback, FeedbackChange } from "@/lib/feedback";
import { createRecordStore } from "./browser-store";
import { feedbackSeeds, MOCK_NOW } from "./mock-source";

/** Thư góp ý mẫu. Thư tự gửi chỉ giữ trong bộ nhớ, không ghi vào trình duyệt. */
type Change = FeedbackChange | { isDeleted: true };

const changeStore = createRecordStore(
  "feedback",
  (value): value is Change =>
    typeof value === "object" &&
    value !== null &&
    ("isDeleted" in value || ("status" in value && "note" in value)),
);
const sent: AdminFeedback[] = [];

export function useMockFeedback(adminNickname: string | null): AdminFeedback[] {
  const changes = changeStore.useValue();
  return [...sent, ...feedbackSeeds].flatMap((item) => {
    const change = changes[item.id];
    if (change === undefined) return [item];
    if ("isDeleted" in change) return [];
    return [
      {
        ...item,
        status: change.status,
        note: change.note || null,
        handledAt: MOCK_NOW,
        handlerNickname: adminNickname,
      },
    ];
  });
}

export const addMockFeedback = (item: AdminFeedback) => void sent.unshift(item);
export const changeMockFeedback = (id: string, change: FeedbackChange) =>
  changeStore.setItem(id, change);
export const deleteMockFeedback = (id: string) =>
  changeStore.setItem(id, { isDeleted: true });
