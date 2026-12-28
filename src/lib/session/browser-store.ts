import { useSyncExternalStore } from "react";
import { MOCK_PREFIX } from "./mock-source";
import { isMockMode } from "./mock-mode";

export interface BrowserStore<T> {
  get: () => T;
  set: (value: T) => void;
  /** Về giá trị ban đầu và bỏ phần đã lưu. */
  reset: () => void;
  useValue: () => T;
}

interface BrowserStoreOptions<T> {
  key: string;
  /** Giá trị khi chưa lưu gì, cũng là giá trị ở server và lần render đầu. */
  initial: T;
  /** Nhận chuỗi đã lưu, có thể đã bị sửa tay nên phải tự kiểm tra. */
  parse: (stored: string) => T;
  serialize: (value: T) => string;
}

/** Các kho đang mở, để khôi phục dữ liệu mẫu mà không phải tải lại trang. */
const openStores = new Map<string, () => void>();

/** Bỏ mọi thay đổi giả lập trong trình duyệt này, trừ các khóa trong `kept`. */
export function resetMockStores(kept: readonly string[]) {
  const prefix = MOCK_PREFIX;
  if (!isMockMode || prefix === null) return;
  const isMock = (key: string) =>
    key.startsWith(prefix) && !kept.includes(key);
  try {
    // Gồm cả kho của những trang chưa mở, nên chưa có trong openStores.
    Object.keys(window.localStorage)
      .filter(isMock)
      .forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Trình duyệt chặn localStorage thì chỉ có phần đang giữ trong bộ nhớ.
  }
  for (const [key, reset] of openStores) {
    if (isMock(key)) reset();
  }
}

/**
 * Kho giả lập nằm trong trình duyệt này. Các tab đang mở cùng đổi theo. Ngoài
 * chế độ mẫu, kho luôn giữ giá trị ban đầu, không đọc và không ghi gì.
 */
export function createBrowserStore<T>({
  key,
  initial,
  parse,
  serialize,
}: BrowserStoreOptions<T>): BrowserStore<T> {
  if (!isMockMode) {
    return {
      get: () => initial,
      set: () => {},
      reset: () => {},
      useValue: () => initial,
    };
  }
  const listeners = new Set<() => void>();
  // undefined là chưa đọc localStorage.
  let current: T | undefined;

  const read = (stored: string | null) =>
    stored === null ? initial : parse(stored);

  const get = () => {
    if (!isMockMode) return initial;
    if (current === undefined) {
      try {
        current = read(window.localStorage.getItem(key));
      } catch {
        // Trình duyệt chặn localStorage thì coi như chưa lưu gì.
        current = initial;
      }
    }
    return current;
  };

  const notify = () => listeners.forEach((listener) => listener());

  const set = (value: T) => {
    if (!isMockMode) return;
    current = value;
    try {
      window.localStorage.setItem(key, serialize(value));
    } catch {
      // Không lưu được thì giá trị chỉ giữ đến khi tải lại trang.
    }
    notify();
  };

  const reset = () => {
    current = initial;
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Chưa từng lưu được thì cũng không có gì để bỏ.
    }
    notify();
  };
  openStores.set(key, reset);

  const subscribe = (listener: () => void) => {
    const onStorage = (event: StorageEvent) => {
      // key là null khi tab khác gọi localStorage.clear().
      if (event.key !== null && event.key !== key) return;
      current = read(event.newValue);
      listener();
    };
    listeners.add(listener);
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  return {
    get,
    set,
    reset,
    useValue: () => useSyncExternalStore(subscribe, get, () => initial),
  };
}

export type StoredRecord<T> = Readonly<Record<string, T>>;

/** Bỏ những mục không đúng kiểu thay vì bỏ cả kho. */
export function parseRecord<T>(
  stored: string,
  isValid: (value: unknown) => value is T,
): StoredRecord<T> {
  let data: unknown;
  try {
    data = JSON.parse(stored);
  } catch {
    return {};
  }
  if (typeof data !== "object" || data === null) return {};
  return Object.fromEntries(
    Object.entries(data).filter((entry): entry is [string, T] =>
      isValid(entry[1]),
    ),
  );
}

export function createRecordStore<T>(
  key: string,
  isValid: (value: unknown) => value is T,
) {
  const store = createBrowserStore<StoredRecord<T>>({
    key: MOCK_PREFIX === null ? key : MOCK_PREFIX + key,
    initial: {},
    parse: (stored) => parseRecord(stored, isValid),
    serialize: JSON.stringify,
  });
  return {
    get: store.get,
    useValue: store.useValue,
    setItem: (id: string, value: T) =>
      store.set({ ...store.get(), [id]: value }),
    /** Bỏ các mục thỏa điều kiện. */
    removeItems: (matches: (id: string, value: T) => boolean) =>
      store.set(
        Object.fromEntries(
          Object.entries(store.get()).filter(
            ([id, value]) => !matches(id, value),
          ),
        ),
      ),
  };
}

/** Khóa của một lựa chọn mà mỗi người chỉ có một lần cho mỗi mục. */
export const toUserKey = (userId: string, itemId: string) =>
  `${userId}:${itemId}`;

/** Id các mục thuộc một người, lấy từ những khóa `toUserKey` tạo ra. */
export function getOwnItemIds(keys: Iterable<string>, userId: string) {
  const prefix = toUserKey(userId, "");
  return [...new Set(keys)]
    .filter((key) => key.startsWith(prefix))
    .map((key) => key.slice(prefix.length));
}

export const isTrue = (value: unknown): value is true => value === true;
