import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({
  user: [] as Record<string, unknown>[],
  session: [] as Record<string, unknown>[],
  account: [] as Record<string, unknown>[],
  verification: [] as Record<string, unknown>[],
}));
vi.mock("./auth.repository", async () => {
  const { memoryAdapter } = await import("better-auth/adapters/memory");
  return {
    authAdapter: () => memoryAdapter(store),
    authRateLimitStorage: () => ({
      consume: async () => ({ allowed: true, retryAfter: null }),
    }),
  };
});

const origin = "http://localhost:3000";
vi.stubEnv("BETTER_AUTH_URL", origin);
vi.stubEnv("BETTER_AUTH_SECRET", crypto.randomUUID());
vi.stubEnv("GOOGLE_CLIENT_ID", "test");
vi.stubEnv("GOOGLE_CLIENT_SECRET", "test");
vi.stubEnv("ALLOWED_EMAIL_DOMAINS", undefined);
const { GET, POST } = await import("@/app/api/auth/[...all]/route");

const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");
/** Google giả: đổi mã lấy id_token của địa chỉ này, null thì từ chối đổi mã. */
function stubGoogle(email: string | null, verified = true) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      email === null
        ? Response.json({ error: "invalid_grant" }, { status: 400 })
        : Response.json({
            access_token: "a",
            refresh_token: "r",
            token_type: "Bearer",
            expires_in: 3600,
            id_token: [
              encode({ alg: "RS256" }),
              encode({
                sub: email,
                email,
                email_verified: verified,
                name: "Tên Google",
                picture: "https://example.com/a.png",
              }),
              "x",
            ].join("."),
          }),
    ),
  );
}
async function signInWithGoogle(query = "code=ok") {
  const started = await POST(
    new Request(`${origin}/api/auth/sign-in/social`, {
      method: "POST",
      headers: { "Content-Type": "application/json", origin },
      body: JSON.stringify({
        provider: "google",
        callbackURL: "/courses/uet-cs1058",
        newUserCallbackURL: "/onboarding?next=%2Fcourses%2Fuet-cs1058",
        errorCallbackURL: "/login?next=%2Fcourses%2Fuet-cs1058",
      }),
    }),
  );
  expect(started.headers.get("cache-control")).toBe("private, no-store");
  const { url } = await started.json();
  const state = new URL(url).searchParams.get("state");
  const cookie = started.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  return GET(
    new Request(`${origin}/api/auth/callback/google?${query}&state=${state}`, {
      headers: { cookie },
    }),
  );
}
const locationOf = (response: Response) =>
  new URL(response.headers.get("location") ?? "", origin);

beforeEach(() => {
  for (const rows of Object.values(store)) rows.length = 0;
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("quay về từ Google", () => {
  it.each([
    "vnu.edu.vn",
    "hus.edu.vn",
    "sv.ussh.edu.vn",
    "st.vju.ac.vn",
    "gdscptit.dev",
    "hsb.edu.vn",
    "uet.edu.vn",
    "ueb.edu.vn",
    "ulis.vnu.edu.vn",
    "vnuis.edu.vn",
  ])(
    "email %s thì tạo tài khoản, không giữ ảnh Google",
    async (domain) => {
      stubGoogle("an@" + domain);
      const response = await signInWithGoogle();
      expect(response.status).toBe(302);
      expect(locationOf(response).pathname).toBe("/onboarding");
      expect(response.headers.getSetCookie().join()).toContain("session_token");
      expect(store.user).toHaveLength(1);
      expect(store.user[0]?.image ?? null).toBeNull();
    },
  );

  it("không giữ token Google, kể cả ở lần đăng nhập sau", async () => {
    stubGoogle("an@vnu.edu.vn");
    for (let i = 0; i < 2; i++) {
      await signInWithGoogle();
      expect(store.account).toHaveLength(1);
      expect(store.account[0]).toMatchObject({
        accessToken: null,
        refreshToken: null,
        idToken: null,
      });
    }
    expect(store.session).toHaveLength(2);
  });

  it.each([
    ["ngoài VNU", "an@gmail.com", true],
    ["giống VNU", "an@evilvnu.edu.vn", true],
    ["VNU chưa xác minh", "an@vnu.edu.vn", false],
    ["HUS chưa xác minh", "an@hus.edu.vn", false],
    ["USSH sai miền", "an@ussh.edu.vn", true],
    ["VJU sai miền", "an@st.vju.ac.vn.example.org", true],
    ["gdscptit.dev chưa xác minh", "an@gdscptit.dev", false],
    ["UED Đà Nẵng", "an@ued.edu.vn", true],
    ["UMP TP.HCM", "an@ump.edu.vn", true],
  ])("email %s thì về trang đăng nhập", async (_, email, verified) => {
    stubGoogle(email, verified);
    const response = await signInWithGoogle();
    expect(response.status).toBe(302);
    const location = locationOf(response);
    expect(location.pathname).toBe("/login");
    expect(Object.fromEntries(location.searchParams)).toEqual({
      next: "/courses/uet-cs1058",
      error: "domain",
    });
    expect(location.href).not.toContain("an%40");
    expect(store.user).toHaveLength(0);
    expect(store.session).toHaveLength(0);
  });

  it("đổi mã hỏng hoặc bấm hủy thì báo failed", async () => {
    stubGoogle(null);
    for (const query of ["code=bad", "error=access_denied"]) {
      const location = locationOf(await signInWithGoogle(query));
      expect(location.pathname).toBe("/login");
      expect(location.searchParams.getAll("error")).toEqual(["failed"]);
      expect(location.searchParams.get("next")).toBe("/courses/uet-cs1058");
      expect(location.searchParams.has("error_description")).toBe(false);
    }
  });

  it("thiếu state cũng về trang đăng nhập", async () => {
    const response = await GET(
      new Request(`${origin}/api/auth/callback/google?code=x&state=sai`),
    );
    expect(response.status).toBe(302);
    expect(locationOf(response).href).toBe(`${origin}/login?error=failed`);
  });
});
