import { createHmac } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { retainedLocks, user, userSanctions } from "@/db/schema";
import { isUserLocked } from "@/lib/scoring";
import type { AccountLock } from "@/lib/types";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Mã băm có khóa bí mật: so được email nhưng không đọc ngược ra được. */
const hashEmail = (email: string) =>
  createHmac("sha256", process.env.BETTER_AUTH_SECRET!)
    .update("retained-lock:" + email.trim().toLowerCase())
    .digest("hex");

const isActive = (lock: AccountLock | null) =>
  isUserLocked({ lock }, new Date().toISOString());

/** Xóa tài khoản khi đang bị khóa thì lệnh khóa vẫn còn, gắn với email. */
export async function retainLock(
  tx: Tx,
  { email, lock }: { email: string; lock: AccountLock | null },
) {
  if (lock === null || !isActive(lock)) return;
  await tx
    .insert(retainedLocks)
    .values({ emailHash: hashEmail(email), lock })
    .onConflictDoUpdate({ target: retainedLocks.emailHash, set: { lock } });
}

/**
 * Áp lại lệnh khóa cho tài khoản đăng ký lại. Gọi lúc lập hồ sơ, vì trước bước
 * đó tài khoản chưa làm được việc nào cần quyền.
 */
export async function restoreLock(tx: Tx, userId: string) {
  const [account] = await tx
    .select({ email: user.email })
    .from(user)
    .where(eq(user.id, userId))
    .for("update");
  if (!account) return;
  const [retained] = await tx
    .delete(retainedLocks)
    .where(eq(retainedLocks.emailHash, hashEmail(account.email)))
    .returning({ lock: retainedLocks.lock });
  if (!retained || !isActive(retained.lock)) return;
  const { lock } = retained;
  await tx.update(user).set({ lock }).where(eq(user.id, userId));
  await tx.insert(userSanctions).values({
    userId,
    level: lock.level,
    reason: "Áp lại từ tài khoản đã xóa: " + lock.reason,
    unlockAt: lock.unlockAt === null ? null : new Date(lock.unlockAt),
  });
}

/** Khóa tạm đã hết hạn thì không còn lý do giữ mã băm. */
export function pruneRetainedLocks() {
  return db
    .delete(retainedLocks)
    .where(
      sql`${retainedLocks.lock}->>'level' = 'temporary' and (${retainedLocks.lock}->>'unlockAt')::timestamptz <= now()`,
    );
}
