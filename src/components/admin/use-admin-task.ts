import { useState } from "react";
import { useToast } from "@astryxdesign/core/Toast";
import { useErrorToast } from "@/components/use-error-toast";
import { ApiError } from "@/lib/api-error";

/** Lỗi 409 mà mục vẫn như cũ, tải lại cũng không khác. */
const ownRules = ["COUNTER_OPEN", "COURSE_EXISTS", "SHARED_COURSE"];

const isStale = (error: unknown) =>
  error instanceof ApiError &&
  (error.status === 404 ||
    (error.status === 409 && !ownRules.includes(error.code)));

/** Chạy từng việc một, để bấm hai lần không gửi hai lần. */
export function useAdminTask() {
  const [isBusy, setIsBusy] = useState(false);
  const showToast = useToast();
  const showError = useErrorToast();

  /** Trả về true khi làm xong. `onStale` chạy khi mục đã bị người khác xử lý. */
  const run = async (
    task: () => Promise<void>,
    onStale: () => void,
  ): Promise<boolean> => {
    if (isBusy) return false;
    setIsBusy(true);
    try {
      await task();
      return true;
    } catch (error) {
      if (isStale(error)) {
        onStale();
        showToast({
          type: "error",
          body: "Người khác vừa xử lý mục này. Danh sách đã được tải lại.",
          uniqueID: "request-error",
        });
      } else showError(error);
      return false;
    } finally {
      setIsBusy(false);
    }
  };
  return { isBusy, run };
}
