import {
  buildAccountExport,
  type AccountExportInput,
} from "@/lib/account-export";
import type { User } from "@/lib/types";
import { useConsentLogs } from "./consent-logs";
import { useOwnReactions } from "./document-reactions";
import { useOwnRequests } from "./document-requests";
import { useContributions, useOwnDisputes } from "./own-documents";
import { mockNow } from "./takedown-store";

/** Mọi dữ liệu của tài khoản đang đăng nhập. Phải nằm trong Suspense. */
export function useAccountExport(
  user: User,
  {
    isRecreated,
    isSample,
  }: { isRecreated: boolean } & Pick<AccountExportInput, "isSample">,
) {
  return buildAccountExport({
    user,
    contributions: useContributions(),
    consentLogs: useConsentLogs(user.id, isRecreated),
    disputes: useOwnDisputes(),
    ...useOwnReactions(),
    requestedCourseSlugs: useOwnRequests(),
    exportedAt: mockNow,
    isSample,
  });
}
