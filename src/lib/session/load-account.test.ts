import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPageRedirect } from "@/lib/account-access";
import type { AccountResponse } from "./account-state";
import { loadAccount, submitSetup } from "./load-account";

const account: AccountResponse = {
  id: "an",
  nickname: "an.k70",
  school: "UET",
  faculty: "CNTT",
  cohort: "K70",
  avatarUrl: null,
  role: "student",
  lock: null,
  showOnLeaderboard: true,
  ready: true,
};
const newAccount = {
  ...account,
  nickname: null,
  school: null,
  faculty: null,
  cohort: null,
  ready: false,
};

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
/** Máy chủ giả: trả lời theo đường dẫn, thiếu thì 404. */
function stubApi(replies: Record<string, [number, unknown]>) {
  fetchMock.mockImplementation(async (input) => {
    const path = String(input).split("?")[0] ?? "";
    const [status, body] = replies[path] ?? [404, { error: "X" }];
    return Response.json(body, { status });
  });
}

describe("các trạng thái phiên", () => {
  it("401 là khách", async () => {
    stubApi({ "/api/account": [401, { error: "LOGIN_REQUIRED" }] });
    const state = await loadAccount();
    expect(state).toMatchObject({ status: "guest", user: null });
    expect(getPageRedirect(state, "/library")).toBe("/login?next=%2Flibrary");
  });

  it("chưa có trường là cần thiết lập, không phải khách", async () => {
    stubApi({ "/api/account": [200, newAccount] });
    const state = await loadAccount();
    expect(state).toMatchObject({ status: "active", setupStep: "profile" });
    expect(state.user?.nickname).toBe("");
    expect(getPageRedirect(state, "/upload")).toBe(
      "/onboarding?next=%2Fupload",
    );
  });

  it("có trường mà chưa sẵn sàng là cần đồng ý lại", async () => {
    stubApi({
      "/api/account": [200, { ...account, ready: false }],
      "/api/account/consent": [200, [{ docType: "terms", action: "accepted" }]],
    });
    const state = await loadAccount();
    expect(state).toMatchObject({
      status: "active",
      setupStep: "terms",
      hasWithdrawnConsent: false,
    });
    expect(getPageRedirect(state, "/upload")).toBe(
      "/onboarding?reason=terms&next=%2Fupload",
    );
  });

  it("phân biệt đã rút đồng ý với điều khoản đổi bản", async () => {
    stubApi({
      "/api/account": [200, { ...account, ready: false }],
      "/api/account/consent": [
        200,
        [
          { docType: "privacy", action: "withdrawn" },
          { docType: "terms", action: "accepted" },
          { docType: "privacy", action: "accepted" },
        ],
      ],
    });
    expect((await loadAccount()).hasWithdrawnConsent).toBe(true);
  });

  it("bị khóa, và khóa tạm đã hết hạn", async () => {
    const lock = { level: "temporary", reason: "x" };
    const withLock = (unlockAt: string) =>
      stubApi({
        "/api/account": [200, { ...account, lock: { ...lock, unlockAt } }],
      });
    withLock("2999-01-01T00:00:00Z");
    const state = await loadAccount();
    expect(state.status).toBe("locked");
    expect(getPageRedirect(state, "/upload")).toBe("/account-locked");
    withLock("2020-01-01T00:00:00Z");
    expect((await loadAccount()).status).toBe("active");
  });

  it("đang hoạt động, quản trị viên", async () => {
    stubApi({ "/api/account": [200, account] });
    expect(await loadAccount()).toMatchObject({
      status: "active",
      setupStep: null,
      isAdmin: false,
    });
    stubApi({ "/api/account": [200, { ...account, role: "admin" }] });
    expect((await loadAccount()).isAdmin).toBe(true);
  });

  it("lỗi mạng hay lỗi máy chủ không thành khách", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(loadAccount()).rejects.toMatchObject({ code: "NETWORK" });
    stubApi({ "/api/account": [500, { error: "INTERNAL" }] });
    await expect(loadAccount()).rejects.toMatchObject({ status: 500 });
  });
});

describe("thiết lập", () => {
  const getSent = () => {
    const [url, init] = fetchMock.mock.lastCall ?? [];
    return { url, method: init?.method, body: JSON.parse(String(init?.body)) };
  };

  it("đồng ý lại gửi y nguyên hồ sơ đang có", async () => {
    stubApi({ "/api/account": [200, account] });
    const { user } = await loadAccount();
    if (user === null) throw new Error("Thiếu người dùng");
    const state = await submitSetup(user, null);
    expect(getSent()).toEqual({
      url: "/api/account",
      method: "POST",
      body: {
        nickname: "an.k70",
        school: "UET",
        faculty: "CNTT",
        cohort: "K70",
        showOnLeaderboard: true,
        terms: true,
        privacy: true,
      },
    });
    expect(state).toMatchObject({ setupStep: null, status: "active" });
  });

  it("lần đầu gửi hồ sơ vừa điền, lỗi thì ném ra để giữ phần đã nhập", async () => {
    stubApi({ "/api/account": [400, { error: "INVALID_INPUT" }] });
    const profile = {
      nickname: "moi",
      school: "HUS",
      faculty: "Toán",
      cohort: "K71",
      showOnLeaderboard: false,
    } as const;
    await expect(submitSetup({} as never, profile)).rejects.toMatchObject({
      code: "INVALID_INPUT",
    });
    expect(getSent().body).toMatchObject(profile);
  });
});
