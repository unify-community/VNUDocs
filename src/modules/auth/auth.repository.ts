import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { consume } from "@/lib/server/rate-limit";

export function authAdapter() {
  return drizzleAdapter(db, { provider: "pg", schema });
}
export function authRateLimitStorage() {
  return {
    consume: (key: string, rule: { window: number; max: number }) =>
      consume("better-auth", key, rule.max, rule.window),
  };
}
