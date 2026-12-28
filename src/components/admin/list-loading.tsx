import { Spinner } from "@astryxdesign/core/Spinner";
import { LoadError } from "@/components/load-error";

/** Chỗ của một danh sách khi chưa đọc xong hoặc đọc lỗi. */
export function ListLoading({
  error,
  onRetry,
}: {
  /** null khi đang tải. */
  error: unknown;
  onRetry: () => void;
}) {
  return (
    <div className="admin-card">
      {error === null ? (
        <Spinner label="Đang tải" />
      ) : (
        <LoadError error={error} onRetry={onRetry} />
      )}
    </div>
  );
}
