import { use } from "react";
import { MOCK_NOW } from "@/lib/data/mock/now";
import { consentActionLabels, consentDocTypeLabels } from "@/lib/labels";
import { TERMS_VERSION } from "@/lib/legal";
import type { ConsentDocType, ConsentLog } from "@/lib/types";
import { createRecordStore } from "./browser-store";
import { loadMockConsentLogs } from "./mock-source";

const purposes: Record<ConsentDocType, string> = {
  terms: "Sử dụng các tính năng cần tài khoản",
  privacy: "Xử lý dữ liệu cá nhân để cung cấp dịch vụ",
  upload_commitment: "Cam kết bản quyền cho tài liệu tải lên",
};

function isConsentLog(value: unknown): value is ConsentLog {
  if (typeof value !== "object" || value === null) return false;
  const log = value as Record<keyof ConsentLog, unknown>;
  return (
    typeof log.id === "string" &&
    typeof log.userId === "string" &&
    typeof log.version === "string" &&
    typeof log.createdAt === "string" &&
    typeof log.docType === "string" &&
    Object.hasOwn(consentDocTypeLabels, log.docType) &&
    typeof log.action === "string" &&
    Object.hasOwn(consentActionLabels, log.action)
  );
}

/** Nhật ký phát sinh trong trình duyệt này, chỉ thêm chứ không sửa hay xóa. */
const logStore = createRecordStore("vnudocs:mock-consent-logs", isConsentLog);

export function addConsentLog(
  entry: Pick<ConsentLog, "userId" | "docType" | "action"> &
    Partial<Pick<ConsentLog, "documentId">>,
) {
  const id = crypto.randomUUID();
  logStore.setItem(id, {
    documentId: null,
    ...entry,
    id,
    version: TERMS_VERSION,
    purpose: purposes[entry.docType],
    createdAt: MOCK_NOW,
  });
}

/** Chủ của các dòng nhật ký được giữ lại sau khi tài khoản đã xóa. */
const toDeletedOwner = (userId: string) => `${userId}:deleted`;

/** Nhật ký phải được giữ, nên chỉ tách khỏi tài khoản tạo lại sau này. */
export function detachConsentLogs(userId: string) {
  for (const [id, log] of Object.entries(logStore.get())) {
    if (log.userId === userId) {
      logStore.setItem(id, { ...log, userId: toDeletedOwner(userId) });
    }
  }
}

const savedLogs = new Map<string, Promise<ConsentLog[]>>();

/** `use` cần cùng một promise ở mọi lần render. */
function loadLogs(userId: string) {
  const logs = savedLogs.get(userId) ?? loadMockConsentLogs(userId);
  savedLogs.set(userId, logs);
  return logs;
}

/** Mới nhất đứng trước. Phải nằm trong Suspense. */
export function useConsentLogs(
  userId: string,
  /** Tài khoản tạo lại sau khi xóa thì không thấy nhật ký của tài khoản cũ. */
  isRecreated: boolean,
): ConsentLog[] {
  const added = Object.values(logStore.useValue()).filter(
    (log) => log.userId === userId,
  );
  const existing = isRecreated ? [] : use(loadLogs(userId));
  return [...existing, ...added]
    .reverse()
    .toSorted((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
