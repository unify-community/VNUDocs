import { useSyncExternalStore } from "react";

/**
 * Id các thông báo của web đã xem, chỉ nằm trong trình duyệt này để khách cũng
 * biết còn tin nào mới. Không có thông tin cá nhân.
 */
const KEY = "vnudocs:seen-announcements";
const MAX_IDS = 100;
const none: readonly string[] = [];
const listeners = new Set<() => void>();
let current: readonly string[] | undefined;

function parse(stored: string | null): readonly string[] {
  try {
    const data: unknown = JSON.parse(stored ?? "[]");
    return Array.isArray(data)
      ? data.filter((id): id is string => typeof id === "string")
      : none;
  } catch {
    return none;
  }
}

function get(): readonly string[] {
  if (current === undefined) {
    try {
      current = parse(window.localStorage.getItem(KEY));
    } catch {
      current = none;
    }
  }
  return current;
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== KEY) return;
    current = parse(event.newValue);
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function markAnnouncementSeen(id: string) {
  if (get().includes(id)) return;
  current = [...get(), id].slice(-MAX_IDS);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Trình duyệt chặn localStorage thì chỉ nhớ tới khi đóng tab.
  }
  listeners.forEach((listener) => listener());
}

export const useSeenAnnouncements = () =>
  useSyncExternalStore(subscribe, get, () => none);
