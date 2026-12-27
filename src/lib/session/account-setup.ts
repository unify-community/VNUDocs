import { TERMS_VERSION } from "@/lib/legal";
import type { Profile } from "@/lib/profile";
import { schoolLabels } from "@/lib/labels";
import type { School, User } from "@/lib/types";
import { createRecordStore } from "./browser-store";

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
/** Phiên bản điều khoản mỗi người đã đồng ý. */
const consentStore = createRecordStore(
  "vnudocs:mock-consents",
  (value) => typeof value === "string",
);

/** Hồ sơ trong mock cộng với phần người dùng đã tự sửa trong trình duyệt này. */
export function useAccountSetup(
  user: User | null,
  /** Người chưa từng thiết lập thì phải làm từ đầu. */
  isNewAccount: boolean,
) {
  const profiles = profileStore.useValue();
  const consents = consentStore.useValue();
  if (user === null) return { user, setupStep: null };

  const profile = profiles[user.id];
  const version = consents[user.id];
  const isOutdated = version !== undefined && version !== TERMS_VERSION;
  const setupStep: SetupStep | null =
    isNewAccount && profile === undefined
      ? "profile"
      : isOutdated
        ? "terms"
        : null;
  return { user: { ...user, ...profile }, setupStep };
}

export const saveProfile = (userId: string, profile: Profile) =>
  profileStore.setItem(userId, profile);

export const acceptTerms = (userId: string) =>
  consentStore.setItem(userId, TERMS_VERSION);
