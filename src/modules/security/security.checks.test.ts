import { afterEach, expect, it, vi } from "vitest";
import { getSecurityChecks } from "./security.checks";

afterEach(() => vi.unstubAllEnvs());

const read = (lastMaintenance: string | null = null) =>
  Object.fromEntries(
    getSecurityChecks(lastMaintenance).map(({ id, state }) => [id, state]),
  );

it("thiếu cấu hình ở bản chạy thật là lỗi, ở máy phát triển là lời nhắc", () => {
  vi.stubEnv("BETTER_AUTH_URL", "http://vnudocs.test");
  vi.stubEnv("CRON_SECRET", "");
  vi.stubEnv("VERCEL_ENV", "production");
  expect(read()).toMatchObject({ https: "fail", cron: "fail" });
  vi.stubEnv("VERCEL_ENV", "");
  expect(read()).toMatchObject({ https: "warn", cron: "warn" });
});

it("không trả giá trị của biến bí mật", () => {
  vi.stubEnv("BETTER_AUTH_SECRET", "gia-tri-bi-mat-dai-hon-32-ky-tu-nhe");
  vi.stubEnv("DATABASE_URL", "postgresql://u:matkhau@x.neon.tech/db");
  const checks = getSecurityChecks(null);
  expect(read()).toMatchObject({ secret: "ok", database: "ok" });
  expect(JSON.stringify(checks)).not.toMatch(/bi-mat|matkhau|neon/);
  expect(checks.every((item) => Object.keys(item).length === 2)).toBe(true);
});

it("nhắc khi việc dọn dẹp đã lâu không chạy", () => {
  const before = (hours: number) =>
    new Date(Date.now() - hours * 3_600_000).toISOString();
  expect(read(before(20)).maintenance).toBe("ok");
  expect(read(before(72)).maintenance).toBe("warn");
});
