import { Button } from "@astryxdesign/core/Button";
import { DOCUMENTS_PER_PAGE } from "@/lib/document-filters";

/** Nút cuối danh sách, ẩn khi đã hiện đủ hoặc không xem thêm được nữa. */
export function MoreDocuments({
  remaining,
  isLoading,
  onClick,
}: {
  remaining: number;
  isLoading: boolean;
  onClick: (() => void) | undefined;
}) {
  if (remaining <= 0 || onClick === undefined) return null;
  return (
    <div className="show-more">
      <Button
        size="lg"
        label={`Xem thêm ${Math.min(DOCUMENTS_PER_PAGE, remaining)} tài liệu`}
        className="px-5"
        isLoading={isLoading}
        onClick={onClick}
      />
    </div>
  );
}
