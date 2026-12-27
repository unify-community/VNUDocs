import { createHmac } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { limits } from "@/db/schema";

import { Failure } from "./http";
export async function rate(action: string, identity: string, max: number) {
  const key = createHmac("sha256", process.env.BETTER_AUTH_SECRET!)
    .update(action + ":" + identity)
    .digest("hex");
  const expires = sql`now()+interval '1 minute'`;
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
    .returning();
  if (row.count > max) throw new Failure(429, "RATE_LIMIT");
}
export async function clearExpiredLimits() {
  await db.delete(limits).where(lt(limits.expires, sql`now()`));
}
