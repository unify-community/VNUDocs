import { getAccount, getConsentLogs, onboard } from "@/lib/client-api";
import type { Profile } from "@/lib/profile";
import type { User } from "@/lib/types";
import {
  hasWithdrawn,
  toAccountState,
  type AccountState,
} from "./account-state";

export interface LoadedAccount extends AccountState {
  hasWithdrawnConsent: boolean;
}

const getNow = () => new Date().toISOString();

/** Lỗi mạng hay lỗi máy chủ thì ném ra, để không nhầm người xem là khách. */
export async function loadAccount(
  signal?: AbortSignal,
): Promise<LoadedAccount> {
  const state = toAccountState(await getAccount(signal), getNow());
  return {
    ...state,
    hasWithdrawnConsent:
      state.setupStep === "terms" &&
      hasWithdrawn(await getConsentLogs("limit=100", signal)),
  };
}

/** `profile` là null khi chỉ đồng ý lại, hồ sơ đang có được gửi lại y nguyên. */
export async function submitSetup(
  user: User,
  profile: Profile | null,
): Promise<LoadedAccount> {
  const { nickname, school, faculty, cohort, showOnLeaderboard } = user;
  const account = await onboard(
    profile ?? { nickname, school, faculty, cohort, showOnLeaderboard },
  );
  return { ...toAccountState(account, getNow()), hasWithdrawnConsent: false };
}
