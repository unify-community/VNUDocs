import { and, eq, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { vnTime } from "@/db/report-sql";
import { dailyVisitors as v } from "@/db/schema";

export const VISIT_LOG_DAYS = 90;
const today = sql`${vnTime(sql`now()`)}::date`;

export async function insertVisit({
  visitor,
  guest,
  isMember,
}: {
  visitor: string;
  /** Mã khách của cùng trình duyệt, bỏ đi khi người này đã đăng nhập. */
  guest: string;
  isMember: boolean;
}) {
  if (isMember)
    await db.delete(v).where(and(eq(v.day, today), eq(v.visitor, guest)));
  await db
    .insert(v)
    .values({ day: today, visitor, isMember })
    .onConflictDoNothing();
}

export async function pruneVisits() {
  await db.delete(v).where(lt(v.day, sql`${today} - ${VISIT_LOG_DAYS}::int`));
}
