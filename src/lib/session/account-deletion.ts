import { removeAccountData, type DeletionMode } from "./account-setup";
import { detachConsentLogs } from "./consent-logs";
import { removeReactions } from "./document-reactions";
import { releaseSubmissions } from "./own-documents";

/** Xóa tài khoản trong trình duyệt này. Nhật ký đồng ý được giữ lại. */
export function deleteAccount(userId: string, mode: DeletionMode) {
  detachConsentLogs(userId);
  releaseSubmissions(userId, mode);
  removeReactions(userId);
  removeAccountData(userId, mode);
}
