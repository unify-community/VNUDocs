import { useEffect } from "react";
import { getRequestedCourses, setCourseRequest } from "@/lib/client-api";
import { getOwnItemIds, toUserKey } from "./browser-store";
import { refreshOnReturn } from "./refresh-on-return";
import { useSession } from "./session-context";
import { createSyncedStore } from "./synced-store";

const requests = createSyncedStore<boolean>();
const loaded = new Map<string, Promise<void>>();

const pending = new Set<string>();

/** Các nút cùng dùng một lần đọc, kể cả khi quay lại tab. */
export function loadRequests(userId: string, refresh = false): Promise<void> {
  const running = loaded.get(userId);
  if (running && (!refresh || pending.has(userId))) return running;
  pending.add(userId);
  const previous = getOwnItemIds(requests.keys(), userId).map((slug) => ({
    slug,
    apply: requests.startLoad(toUserKey(userId, slug)),
  }));
  const result = getRequestedCourses()
    .then(
      (courses) => {
        const active = new Set(courses.map(({ courseSlug }) => courseSlug));
        for (const { slug, apply } of previous) {
          apply(active.delete(slug));
        }
        for (const slug of active) {
          requests.startLoad(toUserKey(userId, slug))(true);
        }
      },
      (error: unknown) => {
        loaded.delete(userId);
        throw error;
      },
    )
    .finally(() => pending.delete(userId));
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
    if (userId === null) return;
    void loadRequests(userId, true).catch(() => undefined);
    return refreshOnReturn(() => {
      void loadRequests(userId, true).catch(() => undefined);
    });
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
