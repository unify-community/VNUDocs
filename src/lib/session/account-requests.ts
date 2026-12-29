import { useEffect } from "react";
import { getRequestedCourses, setCourseRequest } from "@/lib/client-api";
import { toUserKey } from "./browser-store";
import { useSession } from "./session-context";
import { createSyncedStore } from "./synced-store";

const requests = createSyncedStore<boolean>();
const loaded = new Map<string, Promise<void>>();

/** Mỗi tài khoản đọc danh sách môn đã yêu cầu một lần, lỗi thì lần sau đọc lại. */
export function loadRequests(userId: string): Promise<void> {
  const running = loaded.get(userId);
  if (running !== undefined) return running;
  const result = getRequestedCourses().then(
    (courses) => {
      for (const { courseSlug } of courses) {
        const key = toUserKey(userId, courseSlug);
        if (requests.get(key) === undefined) requests.startLoad(key)(true);
      }
    },
    (error: unknown) => {
      loaded.delete(userId);
      throw error;
    },
  );
  loaded.set(userId, result);
  return result;
}

/** Yêu cầu tài liệu của tài khoản thật, một lần cho mỗi môn. */
export function useAccountRequest(courseSlug: string) {
  const { user, setupStep } = useSession();
  const userId = user !== null && setupStep === null ? user.id : null;
  const key = userId === null ? null : toUserKey(userId, courseSlug);
  const hasRequested = requests.useItem(key) ?? false;
  useEffect(() => {
    if (userId !== null) loadRequests(userId).catch(() => undefined);
  }, [userId]);
  return {
    hasRequested,
    toggleRequest: async () => {
      if (key === null || userId === null) return;
      await loadRequests(userId);
      if (requests.get(key) === undefined) requests.startLoad(key)(false);
      await requests.change(key, !hasRequested, (next) =>
        setCourseRequest(courseSlug, next),
      );
    },
  };
}
