import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { getErrorMessage } from "@/lib/api-error";

/** Một phần của trang chưa đọc được từ máy chủ. Không bao giờ thay bằng mẫu. */
export function LoadError({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry: () => void;
}) {
  return (
    <div role="alert">
      <EmptyState
        headingLevel={2}
        title="Chưa tải được phần này"
        description={getErrorMessage(error)}
        actions={<Button size="lg" label="Thử lại" onClick={onRetry} />}
      />
    </div>
  );
}
