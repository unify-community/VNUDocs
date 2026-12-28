import { useToast } from "@astryxdesign/core/Toast";
import { getErrorMessage } from "@/lib/api-error";

/** Báo lỗi của một việc vừa bấm, câu báo mới thay câu cũ. */
export function useErrorToast() {
  const showToast = useToast();
  return (error: unknown) =>
    void showToast({
      type: "error",
      body: getErrorMessage(error),
      uniqueID: "request-error",
    });
}
