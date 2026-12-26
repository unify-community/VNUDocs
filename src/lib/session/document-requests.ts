import { useSyncExternalStore } from "react";
import { mockDocumentRequests } from "@/lib/data/mock/activity";
import { useSession } from "./session-provider";

// Giả lập tới khi có API: yêu cầu có sẵn đọc từ mock, yêu cầu mới gửi chỉ nằm
// trong trình duyệt này.
const STORAGE_KEY = "vnudocs:mock-requests";
const listeners = new Set<() => void>();
const NO_REQUESTS: readonly string[] = [];

// undefined là chưa đọc localStorage.
let sentRequests: readonly string[] | undefined;

const toKey = (userId: string, courseSlug: string) => `${userId}:${courseSlug}`;
const mockKeys = new Set(
  mockDocumentRequests.map(({ userId, courseSlug }) =>
    toKey(userId, courseSlug),
  ),
);

function readStoredRequests(): readonly string[] {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored ? stored.split(",") : NO_REQUESTS;
  } catch {
    // Trình duyệt chặn localStorage thì coi như chưa gửi gì.
    return NO_REQUESTS;
  }
}

const getSentRequests = () => (sentRequests ??= readStoredRequests());

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function addRequest(key: string) {
  if (getSentRequests().includes(key)) return;
  sentRequests = [...getSentRequests(), key];
  try {
    window.localStorage.setItem(STORAGE_KEY, sentRequests.join(","));
  } catch {
    // Không lưu được thì trạng thái chỉ giữ đến khi tải lại trang.
  }
  listeners.forEach((listener) => listener());
}

/** Yêu cầu tài liệu của người đang đăng nhập, một lần cho mỗi môn. */
export function useDocumentRequest(courseSlug: string): {
  hasRequested: boolean;
  sendRequest: () => void;
} {
  const { user } = useSession();
  const sent = useSyncExternalStore(
    subscribe,
    getSentRequests,
    () => NO_REQUESTS,
  );
  if (user === null) {
    return { hasRequested: false, sendRequest: () => undefined };
  }
  const key = toKey(user.id, courseSlug);
  return {
    hasRequested: mockKeys.has(key) || sent.includes(key),
    sendRequest: () => addRequest(key),
  };
}
