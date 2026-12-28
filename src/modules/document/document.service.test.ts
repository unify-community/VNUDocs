import { beforeEach, describe, expect, it, vi } from "vitest";
import { Failure } from "@/lib/server/http";

const mocks = vi.hoisted(() => ({
  findFile: vi.fn(),
  incrementDownload: vi.fn(),
  rate: vi.fn(),
  inlineFile: vi.fn(async () => "https://r2.example/ky"),
}));
vi.mock("./document.repository", () => mocks);
vi.mock("@/modules/auth/auth.service", () => ({
  session: async (req: Request) => req.headers.get("cookie"),
}));
vi.mock("@/modules/user/user.service", () => ({
  member: async (req: Request) => {
    const id = req.headers.get("cookie");
    if (!id) throw new Failure(401, "LOGIN_REQUIRED");
    if (id !== "admin") throw new Failure(403, "ACCESS_DENIED");
    return { id };
  },
}));
vi.mock("@/lib/server/rate-limit", () => ({ rate: mocks.rate }));
vi.mock("@/lib/server/storage", () => ({ inlineFile: mocks.inlineFile }));
const { GET } = await import("@/app/api/documents/[id]/view/route");

const open = (who?: string) =>
  GET(
    new Request("http://localhost/api", {
      headers: who ? { cookie: who } : {},
    }),
    { params: Promise.resolve({ id: crypto.randomUUID() }) },
  );
const stub = (status: string, objectKey: string | null = "documents/a") =>
  mocks.findFile.mockResolvedValue({
    status,
    uploaderId: "owner",
    objectKey,
    mime: "application/pdf",
  });

beforeEach(() => vi.clearAllMocks());

describe("GET /api/documents/{id}/view", () => {
  it.each([
    ["published", 200, 200, 200, 200],
    ["pending", 401, 403, 200, 200],
    ["hidden", 404, 404, 200, 200],
    ["rejected", 404, 404, 200, 404],
    ["removed", 404, 404, 200, 404],
  ])("bài %s", async (status, guest, other, owner, admin) => {
    stub(status);
    expect((await open()).status).toBe(guest);
    expect((await open("other")).status).toBe(other);
    expect((await open("owner")).status).toBe(owner);
    expect((await open("admin")).status).toBe(admin);
  });

  it("không còn tệp hoặc không có bài thì 404", async () => {
    stub("published", null);
    expect((await open("owner")).status).toBe(404);
    mocks.findFile.mockResolvedValue(undefined);
    expect((await open()).status).toBe(404);
  });

  it("đường dẫn 60 giây, không cộng lượt tải, đếm tần suất riêng", async () => {
    stub("published");
    const response = await open();
    expect(await response.json()).toEqual({
      url: "https://r2.example/ky",
      expiresIn: 60,
    });
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(mocks.inlineFile).toHaveBeenCalledWith(
      "documents/a",
      "application/pdf",
    );
    expect(mocks.incrementDownload).not.toHaveBeenCalled();
    expect(mocks.rate).toHaveBeenCalledWith("view", "ip:local", 120);
  });

  it("vượt giới hạn thì 429", async () => {
    stub("published");
    mocks.rate.mockRejectedValueOnce(new Failure(429, "RATE_LIMIT"));
    expect((await open()).status).toBe(429);
  });
});
