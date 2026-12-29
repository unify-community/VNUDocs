import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { verifyHuman } from "./turnstile";

const host = "example.org";
const req = new Request("https://example.org/api/upload", {
  headers: { "x-turnstile-token": "once" },
});
const verify = vi.fn();
beforeEach(() => {
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("BETTER_AUTH_URL", "https://" + host);
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
  vi.stubGlobal("fetch", verify);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});
it("rejects missing production keys and missing tokens before verification", async () => {
  await expect(
    verifyHuman(new Request(req.url), "upload"),
  ).rejects.toMatchObject({ message: "HUMAN_REQUIRED" });
  vi.stubEnv("TURNSTILE_SECRET_KEY", undefined);
  await expect(verifyHuman(req, "upload")).rejects.toMatchObject({
    status: 503,
  });
  expect(verify).not.toHaveBeenCalled();
});
it.each([
  { success: false, action: "upload", hostname: host },
  { success: true, action: "download", hostname: host },
  { success: true, action: "upload", hostname: "another.example.org" },
])("checks the signed result %j", async (result) => {
  verify.mockResolvedValueOnce(Response.json(result));
  await expect(verifyHuman(req, "upload")).rejects.toMatchObject({
    message: "HUMAN_INVALID",
  });
});
it("accepts a matching response and fails closed during outages", async () => {
  verify
    .mockResolvedValueOnce(
      Response.json({ success: true, action: "upload", hostname: host }),
    )
    .mockRejectedValueOnce(new Error());
  await expect(verifyHuman(req, "upload")).resolves.toBeUndefined();
  await expect(verifyHuman(req, "upload")).rejects.toMatchObject({
    status: 503,
  });
});
