import { TERMS_VERSION } from "@/lib/legal";
import type { Profile } from "@/lib/profile";
import { schoolLabels } from "@/lib/labels";
import type { School, User } from "@/lib/types";
import { createRecordStore } from "./browser-store";
import { addConsentLog } from "./consent-logs";

/** Việc còn phải làm trước khi dùng tính năng cần tài khoản. */
export type SetupStep = "profile" | "terms";

const isSchool = (value: unknown): value is School =>
  typeof value === "string" && Object.hasOwn(schoolLabels, value);

function isProfile(value: unknown): value is Profile {
  if (typeof value !== "object" || value === null) return false;
  const profile = value as Record<keyof Profile, unknown>;
  return (
    isSchool(profile.school) &&
    typeof profile.nickname === "string" &&
    typeof profile.faculty === "string" &&
    typeof profile.cohort === "string" &&
    typeof profile.showOnLeaderboard === "boolean"
  );
}

const profileStore = createRecordStore("vnudocs:mock-profiles", isProfile);
/** Ảnh đại diện dạng data URL, chuỗi rỗng là đã xóa ảnh. */
const avatarStore = createRecordStore(
  "vnudocs:mock-avatars",
  (value): value is string =>
    typeof value === "string" &&
    (value === "" || value.startsWith("data:image/")),
);
/** Phiên bản điều khoản mỗi người đã đồng ý, hoặc WITHDRAWN. */
const consentStore = createRecordStore(
  "vnudocs:mock-consents",
  (value) => typeof value === "string",
);

const WITHDRAWN = "withdrawn";

/** Cách xử lý tài liệu đã góp khi xóa tài khoản. */
export type DeletionMode = "delete" | "anonymize";

const deletedAccountStore = createRecordStore(
  "vnudocs:mock-deleted-accounts",
  (value): value is DeletionMode => value === "delete" || value === "anonymize",
);

/** Hồ sơ trong mock cộng với phần người dùng đã tự sửa trong trình duyệt này. */
export function useAccountSetup(
  user: User | null,
  /** Người chưa từng thiết lập thì phải làm từ đầu. */
  isNewAccount: boolean,
) {
  const profiles = profileStore.useValue();
  const avatars = avatarStore.useValue();
  const consents = consentStore.useValue();
  const deletedAccounts = deletedAccountStore.useValue();
  if (user === null) {
    return {
      user,
      setupStep: null,
      hasWithdrawnConsent: false,
      isRecreated: false,
    };
  }

  const isRecreated = deletedAccounts[user.id] !== undefined;
  const profile = profiles[user.id];
  const version = consents[user.id];
  const isOutdated = version !== undefined && version !== TERMS_VERSION;
  const setupStep: SetupStep | null =
    (isNewAccount || isRecreated) && profile === undefined
      ? "profile"
      : isOutdated
        ? "terms"
        : null;
  const avatarUrl = (avatars[user.id] ?? user.avatarUrl) || null;
  return {
    user: { ...user, ...profile, avatarUrl },
    setupStep,
    hasWithdrawnConsent: version === WITHDRAWN,
    /** Tài khoản này đã bị xóa rồi được tạo lại, nên chưa có dữ liệu cũ. */
    isRecreated,
  };
}

export const useAvatarChanges = avatarStore.useValue;

export const saveProfile = (userId: string, profile: Profile) =>
  profileStore.setItem(userId, profile);

/** null là xóa ảnh, về ảnh mặc định. */
export const saveAvatar = (userId: string, avatarUrl: string | null) =>
  avatarStore.setItem(userId, avatarUrl ?? "");

export function acceptTerms(userId: string) {
  consentStore.setItem(userId, TERMS_VERSION);
  addConsentLog({ userId, docType: "terms", action: "accepted" });
  addConsentLog({ userId, docType: "privacy", action: "accepted" });
}

export function withdrawConsent(userId: string) {
  consentStore.setItem(userId, WITHDRAWN);
  addConsentLog({ userId, docType: "privacy", action: "withdrawn" });
}

export function removeAccountData(userId: string, mode: DeletionMode) {
  const isOwn = (id: string) => id === userId;
  profileStore.removeItems(isOwn);
  avatarStore.removeItems(isOwn);
  consentStore.removeItems(isOwn);
  deletedAccountStore.setItem(userId, mode);
}
