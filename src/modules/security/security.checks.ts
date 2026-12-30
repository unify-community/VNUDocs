import { getDomains } from "@/modules/auth/domains";
import type { CheckState, SecurityReport } from "@/lib/security";

const DAY_MS = 86_400_000;

/**
 * Các cấu hình máy chủ tự đọc được. Chỉ nói đạt hay chưa, không bao giờ trả giá
 * trị hay độ dài của khóa bí mật.
 */
export function getSecurityChecks(
  lastMaintenance: string | null,
  now = Date.now(),
): SecurityReport["checks"] {
  const { env } = process;
  const isLive = env.VERCEL_ENV === "production";
  const has = (...names: string[]) => names.every((name) => Boolean(env[name]));
  /** Trên máy phát triển thì thiếu cũng chỉ là lời nhắc. */
  const need = (isMet: boolean): CheckState =>
    isMet ? "ok" : isLive ? "fail" : "warn";
  const isEncrypted =
    /sslmode=(require|verify-ca|verify-full)/.test(env.DATABASE_URL ?? "") ||
    /@[^/]*\.neon\.tech[:/]/.test(env.DATABASE_URL ?? "");
  return [
    { id: "https", state: need(/^https:/.test(env.BETTER_AUTH_URL ?? "")) },
    { id: "secret", state: need((env.BETTER_AUTH_SECRET ?? "").length >= 32) },
    { id: "database", state: need(isEncrypted) },
    {
      id: "human",
      state: need(
        has("TURNSTILE_SECRET_KEY", "NEXT_PUBLIC_TURNSTILE_SITE_KEY"),
      ),
    },
    {
      id: "storage",
      state: need(
        has(
          "R2_ACCOUNT_ID",
          "R2_BUCKET_NAME",
          "R2_ACCESS_KEY_ID",
          "R2_SECRET_ACCESS_KEY",
        ),
      ),
    },
    { id: "domains", state: getDomains().length > 0 ? "ok" : "fail" },
    { id: "mock", state: need(env.NEXT_PUBLIC_MOCK_SESSION !== "true") },
    { id: "cron", state: need(has("CRON_SECRET")) },
    {
      id: "maintenance",
      state:
        lastMaintenance !== null &&
        now - Date.parse(lastMaintenance) < 2 * DAY_MS
          ? "ok"
          : "warn",
    },
    { id: "monitoring", state: has("SENTRY_DSN") ? "ok" : "warn" },
  ];
}
