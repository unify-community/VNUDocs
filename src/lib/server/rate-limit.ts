import { createHmac } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { limits } from "@/db/schema";

import { Failure } from "./http";
// Only remember rejected callers locally. PostgreSQL remains authoritative.
const blocked = new Map<string, number>();
async function countWindow(
  action: string,
  identity: string,
  max: number,
  windowSeconds = 60,
) {
  const key = createHmac("sha256", process.env.BETTER_AUTH_SECRET!)
    .update(action + ":" + identity)
    .digest("hex");
  const bucket = key + ":" + max + ":" + windowSeconds;
  const until = blocked.get(bucket);
  if (until && until > Date.now())
    return {
      allowed: false,
      retryAfter: Math.ceil((until - Date.now()) / 1000),
      count: max + 1,
    };
  if (until) blocked.delete(bucket);
  const expires = sql`now() + make_interval(secs => ${windowSeconds})`;
  const [row] = await db
    .insert(limits)
    .values({ key, count: 1, expires })
    .onConflictDoUpdate({
      target: limits.key,
      set: {
        count: sql`case when rate_limits.expires <= now() then 1 else rate_limits.count+1 end`,
        expires: sql`case when rate_limits.expires <= now() then ${expires} else rate_limits.expires end`,
      },
    })
    .returning({
      count: limits.count,
      retryAfter: sql<number>`greatest(1, ceil(extract(epoch from (rate_limits.expires - now()))))::int`,
    });
  if (row.count > max) {
    if (blocked.size >= 4096) blocked.delete(blocked.keys().next().value!);
    blocked.set(
      bucket,
      Date.now() + Math.min(5000, Math.max(0, row.retryAfter - 1) * 1000),
    );
    return { allowed: false, retryAfter: row.retryAfter, count: row.count };
  }
  return { allowed: true, retryAfter: null, count: row.count };
}
export async function consume(
  action: string,
  identity: string,
  max: number,
  windowSeconds = 60,
) {
  const { allowed, retryAfter } = await countWindow(
    action,
    identity,
    max,
    windowSeconds,
  );
  return { allowed, retryAfter };
}
export async function rate(action: string, identity: string, max: number) {
  const { allowed, count } = await countWindow(action, identity, max);
  if (!allowed) throw new Failure(429, "RATE_LIMIT");
  return count;
}
export async function clearExpiredLimits() {
  await db.delete(limits).where(lt(limits.expires, sql`now()`));
}
