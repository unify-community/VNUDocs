import { Button } from "@astryxdesign/core/Button";
import { useErrorToast } from "./use-error-toast";
import type { PagedList } from "./use-paged-list";

/** Nút đọc trang kế ở cuối một danh sách, ẩn khi đã hiện đủ. */
export function LoadMore({
  list,
  label,
}: {
  list: Pick<PagedList<unknown>, "hasMore" | "isLoadingMore" | "loadMore">;
  label: string;
}) {
  const showError = useErrorToast();
  if (!list.hasMore) return null;
  return (
    <div className="show-more">
      <Button
        size="lg"
        label={label}
        className="px-5"
        isLoading={list.isLoadingMore}
        onClick={() => void list.loadMore().catch(showError)}
      />
    </div>
  );
}
