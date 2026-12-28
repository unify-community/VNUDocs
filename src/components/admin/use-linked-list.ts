import { useEffect, useEffectEvent, useState } from "react";
import { usePagedList, type PagedList } from "@/components/use-paged-list";
import { isUuid } from "@/lib/takedown-form";

export interface AdminList<T> extends Omit<PagedList<T>, "update"> {
  /** Bỏ một mục vừa xử lý xong khỏi danh sách. */
  remove: (id: string) => void;
  /** Đọc lại một mục và thay tại chỗ, để danh sách không nhảy. */
  refresh: (id: string) => Promise<void>;
}

type GetPage<T> = (query: string, signal?: AbortSignal) => Promise<T[]>;

/**
 * Danh sách phân trang mở được thẳng một mục theo mã trên URL, kể cả khi mục đó
 * chưa nằm trong những trang đã đọc. `getPage` phải nhận thêm `id`.
 */
export function useLinkedList<T extends { id: string }>(
  getPage: GetPage<T>,
  linkedId: string | null,
): AdminList<T> {
  /**
   * Mục đứng khác chỗ so với máy chủ. Không đếm chúng thì trang kế có thể lặp
   * lại vài dòng, và dòng lặp được bỏ, chứ không bao giờ sót dòng.
   */
  const [movedIds, setMovedIds] = useState<ReadonlySet<string>>(new Set());
  const [checkedId, setCheckedId] = useState<string | null>(null);
  const list = usePagedList(getPage, ({ id }) => !movedIds.has(id));
  const { items, update } = list;
  const markMoved = (id: string) =>
    setMovedIds((current) => new Set(current).add(id));

  const missingId =
    linkedId !== null &&
    linkedId !== checkedId &&
    isUuid(linkedId) &&
    !list.isLoading &&
    list.error === null &&
    !items.some(({ id }) => id === linkedId)
      ? linkedId
      : null;

  const finishCheck = useEffectEvent((id: string, item?: T) => {
    if (item !== undefined) {
      markMoved(id);
      update((current) => [item, ...current]);
    }
    setCheckedId(id);
  });

  useEffect(() => {
    if (missingId === null) return;
    const controller = new AbortController();
    const { signal } = controller;
    getPage(`id=${encodeURIComponent(missingId)}`, signal).then(
      ([item]) => {
        if (!signal.aborted) finishCheck(missingId, item);
      },
      () => {
        // Không mở được mục trên URL thì vẫn dùng được danh sách.
        if (!signal.aborted) finishCheck(missingId);
      },
    );
    return () => controller.abort();
  }, [missingId, getPage]);

  const reload = () => {
    setCheckedId(null);
    setMovedIds(new Set());
    list.reload();
  };

  return {
    ...list,
    isLoading:
      list.isLoading ||
      missingId !== null ||
      (items.length === 0 && list.hasMore),
    reload,
    remove: (id) => {
      setCheckedId(id);
      update((current) => current.filter((item) => item.id !== id));
      // Hết trang đang giữ mà máy chủ còn thì đọc tiếp.
      if (list.hasMore && items.every((item) => item.id === id)) reload();
    },
    refresh: async (id) => {
      try {
        const [next] = await getPage(`id=${encodeURIComponent(id)}`);
        if (next === undefined) return reload();
        markMoved(id);
        update((current) =>
          current.map((item) => (item.id === id ? next : item)),
        );
      } catch {
        // Việc đã làm xong rồi, chỉ là chưa đọc lại được mục này.
        reload();
      }
    },
  };
}
