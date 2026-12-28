import { isUserLocked } from "@/lib/scoring";
import type { ConsentLog, IsoDateTime, School, User } from "@/lib/types";
import type { SetupStep } from "./account-setup";

/** Hồ sơ từ /api/account. Các ô hồ sơ là null khi chưa thiết lập. */
export type AccountResponse = Omit<
  User,
  "nickname" | "school" | "faculty" | "cohort"
> & {
  nickname: string | null;
  school: School | null;
  faculty: string | null;
  cohort: string | null;
  /** Đã có hồ sơ và đang đồng ý với điều khoản hiện hành. */
  ready: boolean;
};

export interface AccountState {
  status: "guest" | "active" | "locked";
  user: User | null;
  isAdmin: boolean;
  setupStep: SetupStep | null;
}

export const guestState: AccountState = {
  status: "guest",
  user: null,
  isAdmin: false,
  setupStep: null,
};

function getSetupStep(account: AccountResponse): SetupStep | null {
  if (account.ready) return null;
  const { school, nickname, faculty, cohort } = account;
  // Đồng ý lại phải gửi kèm hồ sơ, nên hồ sơ còn thiếu ô nào thì làm lại.
  return school && nickname && faculty && cohort ? "terms" : "profile";
}

/** null là khách, tức là máy chủ trả 401. */
export function toAccountState(
  account: AccountResponse | null,
  now: IsoDateTime,
): AccountState {
  if (account === null) return guestState;
  const { ready, ...profile } = account;
  const user: User = {
    ...profile,
    // Chưa thiết lập thì tạm để trống. Các trang cần hồ sơ chưa mở được.
    nickname: profile.nickname ?? "",
    school: profile.school ?? "OTHER",
    faculty: profile.faculty ?? "",
    cohort: profile.cohort ?? "",
  };
  const isLocked = isUserLocked(user, now);
  return {
    status: isLocked ? "locked" : "active",
    user,
    isAdmin: user.role === "admin" && !isLocked && ready,
    setupStep: getSetupStep(account),
  };
}

/** `logs` xếp mới nhất đứng trước, như /api/account/consent trả về. */
export const hasWithdrawn = (
  logs: readonly Pick<ConsentLog, "docType" | "action">[],
) => logs.find(({ docType }) => docType === "privacy")?.action === "withdrawn";
