import { mockDocumentRequests } from "@/lib/data/mock/activity";
import { createRecordStore, isTrue, toUserKey } from "./browser-store";
import { useSession } from "./session-provider";

// Yêu cầu có sẵn đọc từ mock, yêu cầu mới gửi chỉ nằm trong trình duyệt này.
const store = createRecordStore("vnudocs:mock-requests", isTrue);
const mockKeys = new Set(
  mockDocumentRequests.map(({ userId, courseSlug }) =>
    toUserKey(userId, courseSlug),
  ),
);

/** Yêu cầu tài liệu của người đang đăng nhập, một lần cho mỗi môn. */
export function useDocumentRequest(courseSlug: string): {
  hasRequested: boolean;
  sendRequest: () => void;
} {
  const { user } = useSession();
  const sent = store.useValue();
  if (user === null) {
    return { hasRequested: false, sendRequest: () => undefined };
  }
  const key = toUserKey(user.id, courseSlug);
  return {
    hasRequested: mockKeys.has(key) || sent[key] === true,
    sendRequest: () => store.setItem(key, true),
  };
}
