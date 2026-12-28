import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadInteraction } from "./account-reactions";
import { loadRequests } from "./account-requests";
import { findStanding } from "./account-standing";

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => vi.resetAllMocks());
const reply = (body: unknown, status = 200) =>
  fetchMock.mockImplementationOnce(async () => Response.json(body, { status }));

describe("dữ liệu của tài khoản thật", () => {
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
