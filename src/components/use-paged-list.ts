import { useEffect, useState } from "react";

const PAGE_SIZE = 20;

type GetPage<T> = (query: string, signal?: AbortSignal) => Promise<T[]>;

interface ListState<T> {
  source: GetPage<T> | null;
  attempt: number;
  items: T[];
  hasMore: boolean;
  error: unknown;
}

export interface PagedList<T> {
  items: readonly T[];
  isLoading: boolean;
  /** Lỗi của lần đọc đầu, null khi không lỗi. */
  error: unknown;
  hasMore: boolean;
  isLoadingMore: boolean;
  /** Ném lỗi ra khi không đọc được trang kế. */
  loadMore: () => Promise<void>;
  /** Đọc lại từ đầu, danh sách cũ vẫn hiện tới khi có danh sách mới. */
  reload: () => void;
  update: (change: (items: readonly T[]) => T[]) => void;
}

/**
 * Danh sách đọc từng trang từ API. `getPage` phải là cùng một hàm giữa các lần
 * render, đổi hàm là đổi danh sách. `isCounted` bỏ ra những dòng máy chủ không
 * còn đếm, để trang kế không bị nhảy cóc.
 */
export function usePagedList<T extends { id: string }>(
  getPage: GetPage<T>,
  isCounted: (item: T) => boolean = () => true,
): PagedList<T> {
  const [attempt, setAttempt] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [state, setState] = useState<ListState<T>>({
    source: null,
    attempt: 0,
    items: [],
    hasMore: false,
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    getPage(`limit=${PAGE_SIZE}&offset=0`, signal).then(
      (items) => {
        if (signal.aborted) return;
        const hasMore = items.length === PAGE_SIZE;
        setState({ source: getPage, attempt, items, hasMore, error: null });
      },
      (error: unknown) => {
        if (signal.aborted) return;
        setState({
          source: getPage,
          attempt,
          items: [],
          hasMore: false,
          error,
        });
      },
    );
    return () => controller.abort();
  }, [getPage, attempt]);

  const isCurrent = state.source === getPage;
  const items = isCurrent ? state.items : [];
  const error = isCurrent ? state.error : null;

  return {
    items,
    // Đang thử lại sau lỗi thì cũng là đang tải.
    isLoading: !isCurrent || (error !== null && state.attempt !== attempt),
    error,
    hasMore: isCurrent && state.hasMore,
    isLoadingMore,
    loadMore: async () => {
      if (isLoadingMore) return;
      setIsLoadingMore(true);
      try {
        const offset = items.filter(isCounted).length;
        const page = await getPage(`limit=${PAGE_SIZE}&offset=${offset}`);
        setState((current) => {
          if (current.source !== getPage) return current;
          // Danh sách trên máy chủ có thể vừa đổi, nên bỏ dòng đã có.
          const ids = new Set(current.items.map(({ id }) => id));
          const added = page.filter(({ id }) => !ids.has(id));
          return {
            ...current,
            items: [...current.items, ...added],
            hasMore: page.length === PAGE_SIZE,
          };
        });
      } finally {
        setIsLoadingMore(false);
      }
    },
    reload: () => setAttempt(attempt + 1),
    update: (change) =>
      setState((current) =>
        current.source === getPage
          ? { ...current, items: change(current.items) }
          : current,
      ),
  };
}
