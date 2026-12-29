import { useAccountRequest } from "./account-requests";
import { createRecordStore, getOwnItemIds, toUserKey } from "./browser-store";
import { isMockMode } from "./mock-mode";
import { requestSeeds } from "./mock-source";
import { useSession } from "./session-provider";

// Yêu cầu có sẵn đọc từ mock, yêu cầu mới gửi chỉ nằm trong trình duyệt này.
const store = createRecordStore(
  "requests",
  (value): value is boolean => typeof value === "boolean",
);
const mockKeys = new Set(
  requestSeeds.map(({ userId, courseSlug }) => toUserKey(userId, courseSlug)),
);

/** Slug các môn người đang đăng nhập đã yêu cầu tài liệu. */
export function useOwnRequests(): string[] {
  const { user } = useSession();
  const sent = store.useValue();
  if (user === null) return [];
  return getOwnItemIds(
    [...mockKeys, ...Object.keys(sent)].filter((key) => sent[key] !== false),
    user.id,
  );
}

function useMockRequest(courseSlug: string) {
  const { user } = useSession();
  const sent = store.useValue();
  if (user === null) {
    return { hasRequested: false, toggleRequest: async () => undefined };
  }
  const key = toUserKey(user.id, courseSlug);
  const hasRequested = sent[key] ?? mockKeys.has(key);
  return {
    hasRequested,
    toggleRequest: async () => store.setItem(key, !hasRequested),
  };
}

/** Yêu cầu tài liệu của người đang đăng nhập, một lần cho mỗi môn. */
export const useDocumentRequest = isMockMode
  ? useMockRequest
  : useAccountRequest;
