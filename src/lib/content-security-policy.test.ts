import { expect, it } from "vitest";
import { getContentSecurityPolicy } from "./content-security-policy";

const read = (policy: string, name: string) =>
  policy
    .split("; ")
    .find((part) => part.startsWith(name + " "))
    ?.split(" ")
    .slice(1);

it("chỉ mở đúng kho tệp, Turnstile và Sentry đã cấu hình", () => {
  const policy = getContentSecurityPolicy({
    isDev: false,
    r2AccountId: "abc",
    sentryDsn: "https://khoa@o1.ingest.de.sentry.io/2",
  });
  expect(read(policy, "connect-src")).toEqual([
    "'self'",
    "blob:",
    "https://*.abc.r2.cloudflarestorage.com",
    "https://o1.ingest.de.sentry.io",
  ]);
  expect(read(policy, "script-src")).toContain(
    "https://challenges.cloudflare.com",
  );
  expect(read(policy, "script-src")).not.toContain("'unsafe-eval'");
  expect(policy).not.toContain("khoa");
});

it("thiếu cấu hình vẫn ra chính sách hợp lệ, eval chỉ có khi phát triển", () => {
  const policy = getContentSecurityPolicy({ isDev: true });
  expect(read(policy, "img-src")).toContain(
    "https://*.r2.cloudflarestorage.com",
  );
  expect(read(policy, "script-src")).toContain("'unsafe-eval'");
  expect(policy).not.toContain("undefined");
});
