import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, getErrorMessage } from "./api-error";
import { getSanctions, getRestorable, restoreDocument } from "./admin-api";
import {
  api,
  getAllPages,
  onSessionExpired,
  sendBookmark,
  sendVote,
  withdrawConsent,
  signIn,
} from "./client-api";

const social = vi.hoisted(() => vi.fn());
vi.mock("better-auth/react", () => ({
  createAuthClient: () => ({ signIn: { social } }),
}));

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => vi.resetAllMocks());

const reply = (status: number, body: BodyInit | null = null) =>
  fetchMock.mockImplementation(async () => new Response(body, { status }));
const catchError = (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => error,
  );

describe("gọi API", () => {
  it("ngừng chờ API xác nhận upload sau 45 giây", async () => {
    vi.useFakeTimers();
    try {
      fetchMock.mockImplementationOnce(
        (_url, init) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () =>
              reject(init.signal?.reason),
            );
          }),
      );
      const result = catchError(api.post("upload/test/confirm"));
      await vi.advanceTimersByTimeAsync(45_000);
      expect(await result).toMatchObject({ status: 0, code: "UPLOAD_TIMEOUT" });
    } finally {
      vi.useRealTimers();
    }
  });

  it("rút đồng ý không gửi nội dung và nhận 204", async () => {
    reply(204);
    await expect(withdrawConsent()).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/account/consent",
      expect.objectContaining({ method: "DELETE" }),
    );
    expect(fetchMock.mock.calls[0][1]?.body).toBeUndefined();
  });

  it("đọc lịch sử, lọc tài liệu ẩn và khôi phục theo đúng mã", async () => {
    reply(200, "[]");
    const signal = new AbortController().signal;
    await getSanctions("a/b", signal);
    await getRestorable(signal);
    await restoreDocument("c/d");
    expect(
      fetchMock.mock.calls.map(([url, options]) => [url, options?.method]),
    ).toEqual([
      ["/api/admin/users/a%2Fb/sanctions", "GET"],
      [
        expect.stringMatching(
          /^\/api\/admin\/documents\?status=restorable&limit=\d+&offset=0$/,
        ),
        "GET",
      ],
      ["/api/documents/c%2Fd/restore", "POST"],
    ]);
  });

  it("gửi đúng phương thức và thân JSON", async () => {
    reply(200, "{}");
    await api.post("a", { x: 1 });
    await api.patch("b", { y: 2 });
    await api.get("c");
    const calls = fetchMock.mock.calls.map(([url, init]) => [
      url,
      init?.method,
      init?.body,
    ]);
    expect(calls).toEqual([
      ["/api/a", "POST", '{"x":1}'],
      ["/api/b", "PATCH", '{"y":2}'],
      ["/api/c", "GET", undefined],
    ]);
  });

  it("204 không có thân thì không lỗi", async () => {
    reply(204);
    await expect(sendVote("a", 1)).resolves.toBeUndefined();
    await expect(sendVote("a", 0)).resolves.toBeUndefined();
    await expect(sendBookmark("a", false)).resolves.toBeUndefined();
    const sent = fetchMock.mock.calls.map(([, init]) => init?.method);
    expect(sent).toEqual(["PUT", "DELETE", "DELETE"]);
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe('{"value":1}');
  });

  it("lỗi giữ mã HTTP và mã lỗi", async () => {
    reply(403, '{"error":"SELF_VOTE"}');
    const error = await catchError(api.put("a"));
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 403, code: "SELF_VOTE" });
  });

  it("phản hồi không phải JSON vẫn thành ApiError", async () => {
    reply(502, "<html>Bad gateway</html>");
    expect(await catchError(api.get("a"))).toMatchObject({
      status: 502,
      code: "BAD_RESPONSE",
    });
    // Cổng mạng của quán hay của trường trả trang HTML với mã 200.
    reply(200, "<html>Đăng nhập wifi</html>");
    expect(await catchError(api.get("a"))).toMatchObject({
      status: 502,
      code: "BAD_RESPONSE",
    });
  });

  it("mất mạng là lỗi riêng, hủy giữa chừng thì không", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await catchError(api.get("a"))).toMatchObject({
      status: 0,
      code: "NETWORK",
    });
    const controller = new AbortController();
    controller.abort();
    const error = await catchError(api.get("a", controller.signal));
    expect(error).not.toBeInstanceOf(ApiError);
  });

  it("chỉ 401 mới báo phiên đã hết", async () => {
    const listener = vi.fn();
    const stop = onSessionExpired(listener);
    reply(403, '{"error":"ACCESS_DENIED"}');
    await catchError(api.post("a"));
    expect(listener).not.toHaveBeenCalled();
    reply(401, '{"error":"LOGIN_REQUIRED"}');
    await catchError(api.post("a"));
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
    await catchError(api.post("a"));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("đọc hết danh sách phân trang", async () => {
    const all = Array.from({ length: 230 }, (_, index) => index);
    const items = await getAllPages(async (query) => {
      const params = new URLSearchParams(query);
      const offset = Number(params.get("offset"));
      return all.slice(offset, offset + Number(params.get("limit")));
    });
    expect(items).toEqual(all);
  });
});

describe("đăng nhập Google", () => {
  it("truyền trang quay lại cho cả ba kết quả", async () => {
    social.mockResolvedValue({ error: null });
    await signIn("/courses/uet-cs1058?type=exam");
    const next = encodeURIComponent("/courses/uet-cs1058?type=exam");
    expect(social).toHaveBeenCalledWith({
      provider: "google",
      callbackURL: "/courses/uet-cs1058?type=exam",
      newUserCallbackURL: `/onboarding?next=${next}`,
      errorCallbackURL: `/login?next=${next}`,
    });
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/..//evil.example",
    "javascript:alert(1)",
    "/\t/evil.example",
    "/login?next=/login",
  ])("next độc hại %j thì về trang chủ", async (next) => {
    social.mockResolvedValue({ error: null });
    await signIn(next);
    expect(social).toHaveBeenCalledWith({
      provider: "google",
      callbackURL: "/",
      newUserCallbackURL: "/onboarding",
      errorCallbackURL: "/login",
    });
  });

  it("lỗi của Better Auth thành ApiError", async () => {
    social.mockResolvedValue({
      error: { status: 404, code: "PROVIDER_NOT_FOUND" },
    });
    expect(await catchError(signIn("/"))).toMatchObject({ status: 404 });
    social.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await catchError(signIn("/"))).toMatchObject({ code: "NETWORK" });
  });
});

describe("câu báo lỗi", () => {
  it("mọi mã lỗi của máy chủ đều có câu riêng", async () => {
    const { readdirSync, readFileSync } = await import("node:fs");
    const files = ["src/modules", "src/lib/server"].flatMap((folder) =>
      readdirSync(folder, { recursive: true, encoding: "utf8" })
        .filter((name) => name.endsWith(".ts") && !name.endsWith(".test.ts"))
        .map((name) => readFileSync(`${folder}/${name}`, "utf8")),
    );
    const codes = new Set(
      files.flatMap((source) =>
        [...source.matchAll(/new Failure\(\s*4\d\d,\s*"([A-Z_\d]+)"/g)].map(
          (match) => match[1] ?? "",
        ),
      ),
    );
    expect(codes.size).toBeGreaterThan(30);
    const unknown = getErrorMessage(new ApiError(500, "KHONG_CO"));
    for (const code of codes) {
      expect(getErrorMessage(new ApiError(500, code)), code).not.toBe(unknown);
    }
  });

  it.each([400, 401, 403, 404, 409, 413, 429, 500, 507])(
    "mã HTTP %i lạ vẫn có câu nói cần làm gì, không lộ mã",
    (status) => {
      const message = getErrorMessage(new ApiError(status, "LA"));
      expect(message.length).toBeGreaterThan(20);
      expect(message).not.toMatch(/LA|\d{3}/);
    },
  );

  it("lỗi bất ngờ không lộ nội dung kỹ thuật", () => {
    expect(getErrorMessage(new Error("select * from users"))).not.toContain(
      "select",
    );
  });
});
