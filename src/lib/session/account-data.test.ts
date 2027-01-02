import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadInteraction } from "./account-reactions";
import { loadRequests } from "./account-requests";
import { findStanding } from "./account-standing";
import { setCourseRequest } from "../client-api";
import { createSyncedStore } from "./synced-store";
import { refreshOnReturn } from "./refresh-on-return";

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => vi.resetAllMocks());
const reply = (body: unknown, status = 200) =>
  fetchMock.mockImplementationOnce(async () => Response.json(body, { status }));

describe("dữ liệu của tài khoản thật", () => {
  it("gộp sự kiện khi trở lại tab và dừng theo dõi sau khi rời trang", () => {
    vi.useFakeTimers();
    const page = Object.assign(new EventTarget(), {
      visibilityState: "hidden",
    });
    vi.stubGlobal("document", page);
    vi.stubGlobal("window", new EventTarget());
    const refresh = vi.fn();
    const dispose = refreshOnReturn(refresh);
    try {
      window.dispatchEvent(new Event("online"));
      vi.advanceTimersByTime(200);
      expect(refresh).not.toHaveBeenCalled();
      page.visibilityState = "visible";
      page.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(new Event("focus"));
      vi.advanceTimersByTime(200);
      expect(refresh).toHaveBeenCalledOnce();
      window.dispatchEvent(new Event("online"));
      dispose();
      window.dispatchEvent(new Event("focus"));
      vi.advanceTimersByTime(200);
      expect(refresh).toHaveBeenCalledOnce();
    } finally {
      dispose();
      vi.unstubAllGlobals();
      vi.useRealTimers();
    }
  });

  it("gửi, hủy rồi gửi lại cùng môn bằng đúng phương thức", async () => {
    for (const next of [true, false, true]) {
      fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
      await setCourseRequest("uet-test", next);
    }
    expect(
      fetchMock.mock.calls.map(([url, init]) => [url, init?.method]),
    ).toEqual(
      ["PUT", "DELETE", "PUT"].map((method) => [
        "/api/courses/uet-test/request",
        method,
      ]),
    );
  });
  it("khôi phục yêu cầu khi hủy gặp lỗi mạng", async () => {
    const store = createSyncedStore<boolean>();
    store.startLoad("test")(true);
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    await expect(
      store.change("test", false, (next) => setCourseRequest("test", next)),
    ).rejects.toThrow();
    expect(store.get("test")).toBe(true);
  });
  it("nút vote và nút lưu chỉ gọi /interaction một lần", async () => {
    reply({ vote: -1, bookmarked: true });
    const [first, second] = await Promise.all([
      loadInteraction("u:d1", "d1"),
      loadInteraction("u:d1", "d1"),
    ]);
    expect([first, second]).toEqual([-1, -1]);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "/api/documents/d1/interaction",
    ]);
  });

  it("đọc /interaction lỗi thì lần sau đọc lại được", async () => {
    reply({ error: "INTERNAL" }, 500);
    await expect(loadInteraction("u:d2", "d2")).rejects.toThrow();
    reply({ vote: null, bookmarked: false });
    expect(await loadInteraction("u:d2", "d2")).toBe(0);
  });

  it("danh sách yêu cầu đọc một lần, lỗi thì đọc lại", async () => {
    reply({ error: "INTERNAL" }, 500);
    await expect(loadRequests("u")).rejects.toThrow();
    reply([{ courseSlug: "uet-cs1058" }]);
    await loadRequests("u");
    await loadRequests("u");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    reply([]);
    await Promise.all([loadRequests("u", true), loadRequests("u", true)]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("tìm hạng của mình ở các trang sau", async () => {
    const { signal } = new AbortController();
    const others = Array.from({ length: 100 }, (_, index) => ({
      userId: `u${index}`,
    }));
    reply({ entries: others });
    reply({ entries: [{ userId: "me", rank: 201 }] });
    expect(await findStanding("2026-2", "me", signal)).toMatchObject({
      rank: 201,
    });
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "/api/leaderboard?term=2026-2&limit=100&offset=100",
      "/api/leaderboard?term=2026-2&limit=100&offset=200",
    ]);
    reply({ entries: [] });
    expect(await findStanding("2026-2", "me", signal)).toBeNull();
  });
});
