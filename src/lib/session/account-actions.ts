import { isApiError } from "@/lib/api-error";
import {
  confirmAvatar,
  deleteAccount as sendAccountDeletion,
  deleteAvatar,
  exportAccount,
  getAllPages,
  getConsentLogs,
  patchAccount,
  startAvatarUpload,
} from "@/lib/client-api";
import { useLoaded, type Loaded } from "@/components/use-loaded";
import { getNicknameUnlockAt, type Profile } from "@/lib/profile";
import { putFile } from "@/lib/put-file";
import type { ConsentLog, User } from "@/lib/types";
import { deleteAccount } from "./account-deletion";
import { saveAvatar, saveProfile, type DeletionMode } from "./account-setup";
import { useConsentLogs } from "./consent-logs";
import { isMockMode } from "./mock-mode";
import { useAccountExport } from "./own-data";
import { useSession } from "./session-context";

/** Mọi việc đều ném lỗi khi máy chủ chưa làm được. */
export interface AccountActions {
  /** Gửi phần nào thì đổi phần đó. Navbar và thẻ thư viện đổi theo ngay. */
  saveProfile: (patch: Partial<Profile>) => Promise<void>;
  /** Nhận ảnh JPEG đã cắt dạng data URL, null là xóa ảnh. */
  saveAvatar: (dataUrl: string | null) => Promise<void>;
  /** Xóa xong thì đăng xuất. */
  deleteAccount: (mode: DeletionMode) => Promise<void>;
}

export function toImageFile(dataUrl: string): Blob {
  const data = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
  const bytes = Uint8Array.from(data, (character) => character.charCodeAt(0));
  return new Blob([bytes], { type: "image/jpeg" });
}

export async function uploadAvatar(file: Blob) {
  const target = await startAvatarUpload(file.size);
  await putFile(target, file);
  try {
    await confirmAvatar(target.ticket);
  } catch (error) {
    // Lần xác nhận trước đã xong mà câu trả lời bị mất.
    if (!isApiError(error, "AVATAR_TICKET_USED")) throw error;
  }
}

function useRealActions(): AccountActions {
  const { applyAccount, refresh, leave } = useSession();
  return {
    saveProfile: async (patch) => applyAccount(await patchAccount(patch)),
    saveAvatar: async (dataUrl) => {
      if (dataUrl === null) await deleteAvatar();
      else await uploadAvatar(toImageFile(dataUrl));
      await refresh();
    },
    deleteAccount: async (mode) => {
      await sendAccountDeletion(mode);
      await leave();
    },
  };
}

function useMockActions(user: User): AccountActions {
  const { signOut } = useSession();
  const { nickname, school, faculty, cohort, showOnLeaderboard } = user;
  const profile = { nickname, school, faculty, cohort, showOnLeaderboard };
  return {
    saveProfile: async (patch) => {
      const isRenamed =
        patch.nickname !== undefined && patch.nickname !== nickname;
      saveProfile(user.id, {
        ...profile,
        ...patch,
        nicknameUnlockAt: isRenamed
          ? getNicknameUnlockAt(new Date(), Date.now())
          : user.nicknameUnlockAt,
      });
    },
    saveAvatar: async (dataUrl) => saveAvatar(user.id, dataUrl),
    deleteAccount: async (mode) => {
      deleteAccount(user.id, mode);
      signOut();
    },
  };
}

export const useAccountActions: (user: User) => AccountActions = isMockMode
  ? useMockActions
  : useRealActions;

const loadConsentHistory = (signal: AbortSignal) =>
  getAllPages((page) => getConsentLogs(page, signal));

const useRealConsentHistory = (): Loaded<readonly ConsentLog[]> =>
  useLoaded(loadConsentHistory);

const useMockConsentHistory = (
  userId: string,
  isRecreated: boolean,
): Loaded<readonly ConsentLog[]> => ({
  status: "ready",
  value: useConsentLogs(userId, isRecreated),
  reload: () => undefined,
});

/** Mới nhất đứng trước. Phải nằm trong Suspense. */
export const useConsentHistory: (
  userId: string,
  isRecreated: boolean,
) => Loaded<readonly ConsentLog[]> = isMockMode
  ? useMockConsentHistory
  : useRealConsentHistory;

type ExportLoader = () => Promise<unknown>;

const useRealExport = (): ExportLoader => exportAccount;

function useMockExport(user: User, isRecreated: boolean): ExportLoader {
  const data = useAccountExport(user, { isRecreated, isSample: true });
  return async () => data;
}

/** Hàm đọc mọi dữ liệu của tài khoản. Phải nằm trong Suspense. */
export const useExportLoader: (
  user: User,
  isRecreated: boolean,
) => ExportLoader = isMockMode ? useMockExport : useRealExport;
