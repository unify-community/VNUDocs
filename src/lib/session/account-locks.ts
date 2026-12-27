import { lockLevelLabels } from "@/lib/labels";
import type { AccountLock, User } from "@/lib/types";
import { createRecordStore, type StoredRecord } from "./browser-store";

/** `level` là null khi quản trị viên đã mở khóa hoặc bỏ cảnh cáo. */
type LockChange = Omit<AccountLock, "level"> & {
  level: AccountLock["level"] | null;
};

function isLockChange(value: unknown): value is LockChange {
  if (typeof value !== "object" || value === null) return false;
  const { level, reason, unlockAt } = value as Record<
    keyof LockChange,
    unknown
  >;
  return (
    (level === null ||
      (typeof level === "string" && Object.hasOwn(lockLevelLabels, level))) &&
    typeof reason === "string" &&
    (unlockAt === null || typeof unlockAt === "string")
  );
}

const lockStore = createRecordStore("vnudocs:mock-locks", isLockChange);

export const useLockChanges = lockStore.useValue;

export const setAccountLock = (userId: string, change: LockChange) =>
  lockStore.setItem(userId, change);

export function applyLock(user: User, changes: StoredRecord<LockChange>): User {
  const change = changes[user.id];
  if (change === undefined) return user;
  const { level, reason, unlockAt } = change;
  return { ...user, lock: level === null ? null : { level, reason, unlockAt } };
}
