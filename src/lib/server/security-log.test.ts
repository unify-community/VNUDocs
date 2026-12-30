import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  insertAdminAction,
  insertEvent,
} from "@/modules/security/security.repository";
import { api, Failure } from "./http";
import {
  markAdmin,
  noteAdmin,
  recordEvent,
  toAction,
  toCallerCode,
  toEventKind,
} from "./security-log";

const origin = "http://localhost:3000";
const ID = "0b8f7a52-3c1d-4e5f-8a9b-1c2d3e4f5a6b";
const request = (path: string, method = "GET", from = origin) =>
  new Request(origin + path, { method, headers: { origin: from } });
const events = vi.mocked(insertEvent);
const actions = vi.mocked(insertAdminAction);

let clock = Date.now();
beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubEnv("BETTER_AUTH_URL", origin);
  vi.stubEnv("BETTER_AUTH_SECRET", "x".repeat(32));
  // Mỗi test bắt đầu sau test trước một ngày, nên không còn phần đang chờ.
  clock += 86_400_000;
  vi.setSystemTime(clock);
  return () => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  };
});

describe("nội dung nhật ký", () => {
  it("bỏ mã, từ khóa và tham số khỏi đường dẫn", () => {
    expect(toAction(request(`/api/documents/${ID}/vote`, "PUT"))).toBe(
      "PUT /documents/:id/vote",
    );
    expect(toAction(request("/api/courses/uet-toan/request?q=bi-mat"))).toBe(
      "GET /courses/:id/request",
    );
    expect(toAction(request("/admin/users"))).toBe("GET /admin/users");
  });

  it("không ghi địa chỉ mạng thật", () => {
    vi.stubEnv("VERCEL", "1");
    const from = (ip: string) =>
      new Request(origin, { headers: { "x-vercel-forwarded-for": ip } });
    const code = toCallerCode(from("203.0.113.7"));
    expect(code).toMatch(/^[0-9a-f]{12}$/);
    expect(toCallerCode(from("203.0.113.7"))).toBe(code);
    expect(toCallerCode(from("203.0.113.8"))).not.toBe(code);
  });

  it.each([
    ["/api/admin/users", 401, "LOGIN_REQUIRED", "admin_denied"],
    ["/api/admin/users", 403, "ACCESS_DENIED", "admin_denied"],
    ["/api/maintenance", 401, "UNAUTHORIZED", "admin_denied"],
    ["/api/account", 401, "LOGIN_REQUIRED", undefined],
    ["/api/upload", 403, "ACCESS_DENIED", "access_denied"],
    ["/api/upload", 403, "HUMAN_REQUIRED", undefined],
    ["/api/upload", 403, "HUMAN_INVALID", "human"],
    ["/api/upload", 403, "ORIGIN", "origin"],
    ["/api/upload", 415, "PDF", "bad_file"],
    ["/api/upload", 400, "AVATAR_TICKET", "bad_input"],
    ["/api/upload", 429, "RATE_LIMIT", "rate_limit"],
    ["/api/upload", 503, "HUMAN_UNAVAILABLE", "server_error"],
    ["/api/upload", 409, "FILE_PENDING", undefined],
  ])("%s %i %s thành %s", (path, status, code, kind) => {
    expect(toEventKind(request(path), status, code)).toBe(kind);
  });
});

describe("ghi sự kiện", () => {
  it("bị dồn dập thì gộp lại, không ghi từng lần", async () => {
    const req = request("/api/upload", "POST");
    for (let i = 0; i < 50; i++) await recordEvent(req, "rate_limit");
    expect(events).toHaveBeenCalledTimes(1);
    vi.setSystemTime(Date.now() + 11_000);
    await recordEvent(req, "rate_limit");
    expect(events).toHaveBeenCalledTimes(2);
    expect(events.mock.lastCall?.[0]).toMatchObject({ count: 50 });
  });

  it("đếm đủ từng lượt đăng nhập", async () => {
    const req = request("/api/auth/callback/google");
    await recordEvent(req, "login_ok");
    await recordEvent(req, "login_ok");
    expect(events).toHaveBeenCalledTimes(2);
  });

  it("quá nhiều nơi gọi thì gộp chung thành một dòng", async () => {
    vi.stubEnv("VERCEL", "1");
    for (let i = 0; i < 400; i++)
      await recordEvent(
        new Request(origin + "/api/search", {
          headers: { "x-vercel-forwarded-for": `198.51.100.${i}` },
        }),
        "rate_limit",
      );
    expect(events.mock.calls.length).toBeLessThanOrEqual(121);
    expect(events.mock.lastCall?.[0].caller).toBe("");
  });

  it("nhật ký hỏng thì người dùng vẫn nhận đúng câu trả lời", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    events.mockRejectedValueOnce(new Error("mất kết nối"));
    const handler = api(async () => {
      throw new Failure(429, "RATE_LIMIT");
    });
    const response = await handler(request("/api/search"), {});
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ error: "RATE_LIMIT" });
    expect(events).toHaveBeenCalledOnce();
  });

  it("chặn và ghi yêu cầu gửi từ trang khác", async () => {
    const handler = vi.fn(async () => Response.json({}));
    const response = await api(handler)(
      request("/api/upload", "POST", "https://la.example"),
      {},
    );
    expect(response.status).toBe(403);
    expect(handler).not.toHaveBeenCalled();
    expect(events.mock.lastCall?.[0]).toMatchObject({ kind: "origin" });
  });
});

describe("nhật ký quản trị", () => {
  const act = (status: number, req: Request) =>
    api(async (current) => {
      markAdmin(current, "admin");
      noteAdmin(current, "published");
      if (status !== 200) throw new Failure(status, "REVIEW_CONFLICT");
      return Response.json({});
    })(req, {});

  it("ghi việc đã xong, kèm lựa chọn và mã mục", async () => {
    await act(200, request(`/api/documents/${ID}`, "PATCH"));
    expect(actions).toHaveBeenCalledExactlyOnceWith({
      actorId: "admin",
      detail: "published",
      action: "PATCH /documents/:id",
      target: ID,
    });
  });

  it("không ghi việc chưa thành hay việc chỉ xem", async () => {
    await act(409, request(`/api/documents/${ID}`, "PATCH"));
    await act(200, request("/api/admin/users"));
    expect(actions).not.toHaveBeenCalled();
  });
});
