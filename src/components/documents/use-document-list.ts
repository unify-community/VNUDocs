import { useEffect, useOptimistic, useRef, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  MAX_PAGE,
  toDocumentSearch,
  type DocumentListFilters,
  type DocumentListKind,
} from "@/lib/document-filters";

/**
 * Bộ lọc và số lượt "Xem thêm" nằm trên URL, máy chủ lọc rồi trả danh sách mới.
 * Lựa chọn đổi ngay khi bấm, không đợi máy chủ. Gắn `listRef` vào thẻ danh sách
 * để chuyển focus tới tài liệu mới đầu tiên sau khi xem thêm.
 */
export function useDocumentList({
  filters,
  list,
  query,
  page,
}: {
  filters: DocumentListFilters;
  list: DocumentListKind;
  query?: string;
  page: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [shown, setShown] = useOptimistic(filters);
  const [isPending, startTransition] = useTransition();
  const listRef = useRef<HTMLUListElement>(null);
  const focusIndex = useRef<number | null>(null);

  useEffect(() => {
    if (focusIndex.current === null) return;
    const item = listRef.current?.children[focusIndex.current];
    focusIndex.current = null;
    item?.querySelector<HTMLElement>("h2[tabindex], a")?.focus();
  }, [page]);

  const change = (next: Partial<DocumentListFilters>) => {
    const merged = { ...shown, ...next };
    const search = toDocumentSearch(merged, list, query);
    startTransition(() => {
      setShown(merged);
      router.push(`${pathname}${search}`, { scroll: false });
    });
  };
  const showMore = () => {
    focusIndex.current = listRef.current?.children.length ?? null;
    const search = toDocumentSearch(shown, list, query, page + 1);
    startTransition(() =>
      router.replace(`${pathname}${search}`, { scroll: false }),
    );
  };
  return {
    filters: shown,
    change,
    /** undefined khi đã xem tới lượt cuối cho phép. */
    showMore: page < MAX_PAGE ? showMore : undefined,
    isPending,
    listRef,
  };
}
