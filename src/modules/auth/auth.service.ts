import { betterAuth } from "better-auth";
import { APIError, getOAuthState } from "better-auth/api";
import { recordEvent } from "@/lib/server/security-log";
import { authAdapter, authRateLimitStorage } from "./auth.repository";
import { identitySchema } from "./auth.schema";
import { getDomains } from "./domains";
import type { VerifiedIdentity } from "./auth.types";

function matchesDomain({ email }: VerifiedIdentity) {
  const domain = email.toLowerCase().split("@")[1];
  return Boolean(domain) && getDomains().includes(domain);
}
export function allowed(email: string, verified: boolean) {
  const result = identitySchema.safeParse({ email, verified });
  return result.success && matchesDomain(result.data);
}
const LOGIN_PATH = "/login";
type LoginError = "domain" | "failed";
/** Trang đăng nhập kèm lý do, giữ lại trang người dùng muốn quay về. */
function toLoginError(location: string | null | undefined, error: LoginError) {
  // Địa chỉ gốc chỉ để đọc đường dẫn tương đối.
  const next = new URL(
    location || LOGIN_PATH,
    "http://vnudocs.invalid",
  ).searchParams.get("next");
  return (
    LOGIN_PATH +
    "?" +
    new URLSearchParams({ ...(next === null ? {} : { next }), error })
  );
}
async function rejectDomain(): Promise<never> {
  const state = await getOAuthState();
  throw new APIError("FOUND", undefined, {
    Location: toLoginError(state?.errorURL, "domain"),
  });
}
/**
 * Google chỉ dùng để xác nhận email lúc đăng nhập. Web không gọi Google thay
 * người dùng nên không giữ token, đọc được database cũng không lấy được gì.
 */
const dropTokens = async () => ({
  data: { accessToken: null, refreshToken: null, idToken: null },
});
function createAuth() {
  const baseURL = process.env.BETTER_AUTH_URL;
  return betterAuth({
    baseURL,
    trustedOrigins: baseURL ? [new URL(baseURL).origin] : undefined,
    database: authAdapter(),
    rateLimit: { customStorage: authRateLimitStorage() },
    advanced: process.env.VERCEL
      ? { ipAddress: { ipAddressHeaders: ["x-vercel-forwarded-for"] } }
      : undefined,
    onAPIError: { errorURL: LOGIN_PATH },
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        async mapProfileToUser(profile) {
          if (!allowed(profile.email, profile.email_verified))
            await rejectDomain();
          return { image: undefined };
        },
      },
    },
    databaseHooks: {
      account: {
        create: { before: dropTokens },
        update: { before: dropTokens },
      },
      user: {
        create: {
          before: async (data) =>
            allowed(data.email, data.emailVerified) ? { data } : false,
        },
      },
    },
  });
}
let instance: ReturnType<typeof createAuth>;
export function auth() {
  return (instance ??= createAuth());
}
/**
 * Google đưa trình duyệt thẳng về đây, nên mọi lỗi ở bước này phải quay lại
 * trang đăng nhập thay vì hiện JSON hay trang lỗi.
 */
export async function handleAuth(req: Request) {
  if (!new URL(req.url).pathname.startsWith("/api/auth/callback/")) {
    const response = await auth().handler(req);
    if (response.status === 429) await recordEvent(req, "rate_limit");
    if (response.status >= 500) await recordEvent(req, "server_error");
    return response;
  }
  const response = await auth()
    .handler(req)
    .catch((err: unknown) => {
      console.error("Auth error", err instanceof Error ? err.name : "unknown");
      return Response.error();
    });
  const location = response.headers.get("location");
  const error =
    location === null
      ? null
      : new URL(location, req.url).searchParams.get("error");
  const isDone = response.status === 302 && error === null;
  const isWrongDomain = response.status === 302 && error === "domain";
  await recordEvent(
    req,
    isDone ? "login_ok" : isWrongDomain ? "login_domain" : "login_failed",
  );
  if (isDone || isWrongDomain) return response;
  const headers = new Headers(response.headers);
  headers.delete("content-type");
  headers.delete("content-length");
  headers.set("location", toLoginError(location, "failed"));
  return new Response(null, { status: 302, headers });
}
export async function session(req: Request) {
  if (!req.headers.has("cookie")) return null;
  const data = await auth().api.getSession({ headers: req.headers });
  return data && allowed(data.user.email, data.user.emailVerified)
    ? data.user.id
    : null;
}
