import { beforeEach, describe, expect, it, vi } from "vitest";
import { revalidateTag } from "next/cache";
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
import { TERMS_VERSION } from "@/lib/legal";

const repository = vi.hoisted(() => ({
  findUser: vi.fn(),
  latestConsent: vi.fn(),
  saveProfile: vi.fn(),
  updateProfile: vi.fn(),
}));
vi.mock("./user.repository", () => repository);
vi.mock("@/modules/auth/auth.service", () => ({
  session: async (req: Request) => req.headers.get("cookie"),
}));
vi.mock("@/modules/interaction/interaction.repository", () => ({
  saved: async () => [],
  myRequests: async () => [],
}));
vi.mock("@/lib/server/rate-limit", () => ({ rate: vi.fn() }));

const origin = "http://localhost:3000";
vi.stubEnv("BETTER_AUTH_URL", origin);
const { PATCH, POST } = await import("@/app/api/account/route");
const { GET: bookmarks } = await import("@/app/api/account/bookmarks/route");
const { GET: requests } = await import("@/app/api/account/requests/route");

const accepted = [
  { version: TERMS_VERSION, action: "accepted" },
  { version: TERMS_VERSION, action: "accepted" },
];
const locked = { level: "permanent", reason: "x" };
function signInAs(user: object | undefined, consents: object[] = accepted) {
  repository.findUser.mockResolvedValue(
    user && {
      id: "an",
      nickname: "an.k70",
      school: "UET",
      faculty: "CNTT",
      cohort: "K70",
      avatarUrl: null,
      role: "student",
      lock: null,
      showOnLeaderboard: true,
      ...user,
    },
  );
  repository.latestConsent.mockResolvedValue(consents);
}
const send = (method: string, body?: unknown) =>
  new Request(origin + "/api/account", {
    method,
    headers: { origin, cookie: "an", "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

beforeEach(() => vi.clearAllMocks());

describe("PATCH /api/account", () => {
  it("chỉ ghi trường được gửi, không ghi lần đồng ý", async () => {
    signInAs({});
    const response = await PATCH(send("PATCH", { cohort: " K71 " }), {});
    expect(response.status).toBe(200);
    expect(revalidateTag).toHaveBeenCalledWith("public-identity", {
      expire: 0,
    });
    expect(repository.updateProfile).toHaveBeenCalledWith("an", {
      cohort: "K71",
    });
    expect(repository.saveProfile).not.toHaveBeenCalled();
  });

  it.each([
    ["chưa đăng nhập", undefined, accepted, 401],
    ["chưa đồng ý", {}, [], 403],
    [
      "điều khoản bản cũ",
      {},
      accepted.map((log) => ({ ...log, version: "v0" })),
      403,
    ],
  ])("%s thì không sửa được", async (_, user, consents, status) => {
    signInAs(user, consents);
    const response = await PATCH(send("PATCH", { cohort: "K71" }), {});
    expect(response.status).toBe(status);
    expect(repository.updateProfile).not.toHaveBeenCalled();
  });

  it("tài khoản bị khóa chỉ rút được tên khỏi bảng xếp hạng", async () => {
    signInAs({ lock: locked });
    for (const body of [
      { cohort: "K71" },
      { showOnLeaderboard: true },
      { showOnLeaderboard: false, nickname: "moi" },
    ]) {
      expect((await PATCH(send("PATCH", body), {})).status).toBe(403);
    }
    expect(repository.updateProfile).not.toHaveBeenCalled();
    const allowed = send("PATCH", { showOnLeaderboard: false });
    expect((await PATCH(allowed, {})).status).toBe(200);
    expect(repository.updateProfile).toHaveBeenCalledWith("an", {
      showOnLeaderboard: false,
    });
  });

  it("đổi trường hay khoa thì khoa phải thuộc trường đó", async () => {
    signInAs({});
    const status = async (body: object) =>
      (await PATCH(send("PATCH", body), {})).status;
    expect(await status({ faculty: "Khoa Công nghệ thông tin" })).toBe(200);
    expect(await status({ faculty: "Khoa Vật lý" })).toBe(400);
    expect(await status({ school: "HUS" })).toBe(400);
    expect(await status({ school: "HUS", faculty: "Khoa Vật lý" })).toBe(200);
  });

  it("thân rỗng hoặc trường lạ là dữ liệu sai", async () => {
    signInAs({});
    for (const body of [{}, { role: "admin" }, { school: "ABC" }]) {
      expect((await PATCH(send("PATCH", body), {})).status).toBe(400);
    }
  });
});

it("POST ghi đúng phiên bản điều khoản đang dùng", async () => {
  signInAs({ school: null }, []);
  const body = {
    school: "UET",
    nickname: "an.k70",
    faculty: "Khoa Công nghệ thông tin",
    cohort: "K70",
    terms: true,
    privacy: true,
  };
  await POST(send("POST", body), {});
  expect(repository.saveProfile).toHaveBeenCalledWith(
    "an",
    expect.objectContaining({ nickname: "an.k70" }),
    TERMS_VERSION,
  );
});

it("POST khi đang bị khóa chỉ để đồng ý lại, không đổi được hồ sơ", async () => {
  const profile = {
    school: "UET",
    nickname: "an.k70",
    faculty: "Khoa Công nghệ thông tin",
    cohort: "K70",
  };
  signInAs({ ...profile, lock: locked, showOnLeaderboard: false }, []);
  const status = async (change: object) =>
    (
      await POST(
        send("POST", { ...profile, terms: true, privacy: true, ...change }),
        {},
      )
    ).status;
  expect(await status({ nickname: "ten.moi" })).toBe(403);
  expect(await status({ cohort: "K71" })).toBe(403);
  expect(await status({ showOnLeaderboard: true })).toBe(403);
  expect(repository.saveProfile).not.toHaveBeenCalled();
  expect(await status({})).toBe(200);
  expect(repository.saveProfile).toHaveBeenCalledOnce();
});

describe("danh sách đã lưu và yêu cầu", () => {
  it.each([
    ["đang bị khóa", { lock: locked }, accepted, 200],
    ["chưa đồng ý", {}, [], 403],
    ["chưa đăng nhập", undefined, accepted, 401],
  ])("tài khoản %s", async (_, user, consents, status) => {
    signInAs(user, consents);
    for (const list of [bookmarks, requests]) {
      expect((await list(send("GET"), {})).status).toBe(status);
    }
  });
});
