import { useSyncExternalStore } from "react";

interface Item<T> {
  /** Giá trị máy chủ đang giữ. */
  confirmed: T;
  /** Giá trị đang hiện, đổi ngay khi bấm. */
  desired: T;
  isSending: boolean;
}

/**
 * Các lựa chọn đổi ngay trên giao diện rồi mới gửi lên máy chủ. Mỗi mục chỉ gửi
 * một yêu cầu một lúc, nên bấm nhanh nhiều lần vẫn ra đúng lựa chọn cuối. Chỉ
 * nằm trong bộ nhớ của tab.
 */
export function createSyncedStore<T extends string | number | boolean>() {
  const items = new Map<string, Item<T>>();
  const listeners = new Set<() => void>();

  const set = (key: string, item: Item<T>) => {
    items.set(key, item);
    listeners.forEach((listener) => listener());
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  };
  const get = (key: string | null) =>
    key === null ? undefined : items.get(key)?.desired;

  return {
    get,
    keys: () => items.keys(),
    /** undefined khi chưa biết máy chủ đang giữ gì. */
    useItem: (key: string | null) =>
      useSyncExternalStore(
        subscribe,
        () => get(key),
        () => undefined,
      ),
    /**
     * Gọi trước khi đọc từ máy chủ. Hàm trả về nhận kết quả, và bỏ qua kết quả
     * đó nếu trong lúc chờ mục này đã đổi.
     */
    startLoad: (key: string) => {
      const before = items.get(key);
      return (value: T) => {
        if (items.get(key) !== before || before?.isSending) return;
        set(key, { confirmed: value, desired: value, isSending: false });
      };
    },
    /**
     * Mục phải có sẵn giá trị. Lỗi thì trả lại giá trị máy chủ đang giữ rồi ném
     * lỗi ra.
     */
    change: async (
      key: string,
      desired: T,
      send: (value: T) => Promise<unknown>,
    ) => {
      const item = items.get(key);
      if (item === undefined) throw new Error(`Chưa tải mục ${key}`);
      set(key, { ...item, desired, isSending: true });
      // Vòng lặp đang chạy sẽ gửi tiếp giá trị mới nhất.
      if (item.isSending) return;
      let { confirmed } = item;
      for (;;) {
        const next = items.get(key)?.desired ?? confirmed;
        if (next === confirmed) break;
        try {
          await send(next);
        } catch (error) {
          set(key, { confirmed, desired: confirmed, isSending: false });
          throw error;
        }
        confirmed = next;
      }
      set(key, { confirmed, desired: confirmed, isSending: false });
    },
  };
}
