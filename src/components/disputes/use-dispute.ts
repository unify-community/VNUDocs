import { useCallback, useState } from "react";
import { useLoaded, type Loaded } from "@/components/use-loaded";
import { ApiError } from "@/lib/api-error";
import {
  getOwnDispute,
  sendCounterNotice,
  type OwnDispute,
} from "@/lib/client-api";
import { isMockMode } from "@/lib/session/mock-mode";
import { useOwnDispute as useMockOwnDispute } from "@/lib/session/own-documents";
import {
  getSourceReportId,
  mockNow,
  sendCounter,
} from "@/lib/session/takedown-store";
import { toTakedownRecord, type TakedownRecord } from "@/lib/takedown";
import type { TakedownRequest } from "@/lib/types";

export type CounterNoticeInput = Parameters<typeof sendCounterNotice>[1];

export interface DisputeView {
  dispute: TakedownRecord;
  title: string;
  now: string;
  /** Chữ thay cho nội dung khi bản mẫu không lưu nó. */
  details: Pick<TakedownRequest, "reason" | "evidence"> | string;
  /** Ném lỗi khi máy chủ chưa nhận. */
  sendCounter: (notice: CounterNoticeInput) => Promise<void>;
}

/** null khi không có hồ sơ này, hoặc tài liệu không phải của người đang xem. */
async function loadDispute(
  id: string,
  signal: AbortSignal,
): Promise<OwnDispute | null> {
  try {
    return await getOwnDispute(id, signal);
  } catch (error) {
    // Mã sai dạng thì máy chủ trả 400.
    const isMissing =
      error instanceof ApiError && [400, 404].includes(error.status);
    if (isMissing) return null;
    throw error;
  }
}

function useAccountDispute(id: string): Loaded<DisputeView | null> {
  const [now] = useState(() => new Date().toISOString());
  const loaded = useLoaded(
    useCallback((signal: AbortSignal) => loadDispute(id, signal), [id]),
  );
  if (loaded.status !== "ready") return loaded;
  const { value, reload } = loaded;
  if (value === null) return { ...loaded, value };
  return {
    ...loaded,
    value: {
      dispute: toTakedownRecord(value),
      title: value.documentTitle,
      now,
      details: value,
      sendCounter: async (notice) => {
        try {
          await sendCounterNotice(id, notice);
        } catch (error) {
          // Hồ sơ vừa đổi trạng thái thì trang phải theo.
          if (error instanceof ApiError && error.status === 409) reload();
          throw error;
        }
        reload();
      },
    },
  };
}

function useMockDispute(id: string): Loaded<DisputeView | null> {
  const found = useMockOwnDispute(id);
  const reload = () => undefined;
  if (found === null) return { status: "ready", value: null, reload };
  const { dispute, document } = found;
  return {
    status: "ready",
    reload,
    value: {
      dispute,
      title: document.title,
      now: mockNow,
      details:
        dispute.details ??
        (getSourceReportId(id) === null
          ? "Bản xem thử không lưu nội dung và chứng cứ của hồ sơ mới gửi."
          : "Ban quản trị mở hồ sơ này từ một báo cáo vi phạm khẩn cấp."),
      sendCounter: async () => sendCounter(dispute),
    },
  };
}

export const useDispute = isMockMode ? useMockDispute : useAccountDispute;
