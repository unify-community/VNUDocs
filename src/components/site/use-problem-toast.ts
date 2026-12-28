import { useToast } from "@astryxdesign/core/Toast";
import { ApiError, getErrorMessage } from "@/lib/api-error";

/** Báo lỗi của một việc vừa làm. Phiên hết hạn đã có cửa sổ mời đăng nhập lại. */
export function useProblemToast() {
  const showToast = useToast();
  return (error: unknown, uniqueID: string) => {
    if (error instanceof ApiError && error.status === 401) return;
    showToast({ type: "error", body: getErrorMessage(error), uniqueID });
  };
}
