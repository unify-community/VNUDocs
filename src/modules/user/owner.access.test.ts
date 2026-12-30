import { drizzle } from "drizzle-orm/pg-proxy";
import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
import { TERMS_VERSION } from "@/lib/legal";

/** Người đang đăng nhập. Bài và hồ sơ trong mọi yêu cầu là của người khác. */
const ACTOR = "binh";
const OWNER = "an";
const ID = "0b8f7a52-3c1d-4e5f-8a9b-1c2d3e4f5a6b";
const origin = "http://localhost:3000";
vi.stubEnv("BETTER_AUTH_URL", origin);
vi.stubEnv("BETTER_AUTH_SECRET", "bi-mat-chi-dung-trong-test-0123456789");

const { queries, storage } = vi.hoisted(() => ({
  queries: [] as { sql: string; params: unknown[] }[],
  storage: {
    remove: vi.fn(),
    copyAndCheck: vi.fn(),
    copyObjectAndCheck: vi.fn(),
    putObject: vi.fn(async () => "https://r2.example/ky"),
  },
}));
vi.mock("@/modules/auth/auth.service", () => ({
  session: async (req: Request) => req.headers.get("cookie"),
}));
vi.mock("@/lib/server/rate-limit", () => ({ rate: vi.fn() }));
vi.mock("@/lib/server/storage", () => storage);
vi.mock("@/modules/user/user.repository", async (load) => ({
  ...(await load<typeof import("./user.repository")>()),
  reserveAvatar: vi.fn(async () => false),
  findUser: async (id: string) => ({
    id,
    nickname: id,
    school: "UET",
    faculty: "CNTT",
    cohort: "K70",
    avatarUrl: null,
    role: "student",
    lock: null,
    showOnLeaderboard: true,
  }),
  latestConsent: async () => [
    { version: TERMS_VERSION, action: "accepted" },
    { version: TERMS_VERSION, action: "accepted" },
  ],
}));
vi.mock("@/db", () => {
  const db = drizzle(async (sql, params) => {
    queries.push({ sql, params });
    // Môn học thì có, còn lại coi như máy chủ không tìm thấy gì.
    return {
      rows: sql.includes('from "course_listing"') ? [["uet-cs1058"]] : [],
    };
  });
  return {
    db: Object.assign(db, {
      transaction: (run: (tx: typeof db) => unknown) => run(db),
    }),
  };
});

type Handler = (req: Request, ctx: never) => Promise<Response>;
const call = (
  handler: Handler,
  method: string,
  { body, as = ACTOR }: { body?: object; as?: string | null } = {},
) =>
  handler(
    new Request(`${origin}/api`, {
      method,
      headers: { origin, ...(as !== null && { cookie: as }) },
      body: body && JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: ID }) } as never,
  );

/** Mọi điều kiện `cột = $n` trong câu lệnh đều đang so với người đăng nhập. */
function isBoundToActor(
  { sql, params }: { sql: string; params: unknown[] },
  column: string,
) {
  const slots = [...sql.matchAll(new RegExp(`"${column}" = \\$(\\d+)`, "g"))];
  return (
    slots.length > 0 &&
    slots.every(([, index]) => params[Number(index) - 1] === ACTOR)
  );
}

const party = {
  name: "Người thử",
  address: "Địa chỉ thử",
  email: "thu@example.com",
  phone: "0000000000",
  idNumber: "000000000000",
};
const documentRoute = await import("@/app/api/documents/[id]/route");
const resubmitRoute = await import("@/app/api/documents/[id]/resubmit/route");
const confirmRoute = await import("@/app/api/upload/[id]/confirm/route");
const disputeRoute = await import("@/app/api/account/disputes/[id]/route");
const counterRoute =
  await import("@/app/api/account/disputes/[id]/counter/route");
const avatarRoute = await import("@/app/api/account/avatar/route");
const avatarConfirmRoute =
  await import("@/app/api/account/avatar/confirm/route");
const accountRoute = await import("@/app/api/account/route");

beforeEach(() => {
  vi.clearAllMocks();
  queries.length = 0;
});

describe("đổi id sang bài hoặc hồ sơ của người khác", () => {
  const rows: [string, Handler, string, number, object?][] = [
    ["xóa bài", documentRoute.DELETE, "DELETE", 404],
    [
      "sửa và gửi lại bài",
      resubmitRoute.POST,
      "POST",
      409,
      {
        title: "Đề thử",
        courseSlug: "uet-cs1058",
        type: "exam",
        copyright: true,
        uploaderId: OWNER,
      },
    ],
    ["xác nhận tải lên", confirmRoute.POST, "POST", 404],
    ["xem hồ sơ tranh chấp", disputeRoute.GET, "GET", 404],
    [
      "gửi phản đối",
      counterRoute.POST,
      "POST",
      404,
      {
        party,
        statement: "Bài do tôi viết",
        evidence: ["Bản nháp"],
        commitment: true,
      },
    ],
  ];

  it.each(rows)("%s bị từ chối", async (_, handler, method, status, body) => {
    expect((await call(handler, method, { body })).status).toBe(status);
    const touched = queries.filter(({ params }) => params.includes(ID));
    expect(touched.length).toBeGreaterThan(0);
    for (const query of touched) {
      expect(isBoundToActor(query, "uploader_id")).toBe(true);
    }
    // Id người khác gửi kèm trong nội dung không được dùng tới.
    expect(queries.flatMap(({ params }) => params)).not.toContain(OWNER);
    expect(storage.copyAndCheck).not.toHaveBeenCalled();
    expect(storage.remove).not.toHaveBeenCalled();
  });

  it.each(rows)("%s: khách phải đăng nhập", async (...row) => {
    const [, handler, method, , body] = row;
    const response = await call(handler, method, { body, as: null });
    expect(response.status).toBe(401);
    expect(queries).toEqual([]);
  });
});

describe("dữ liệu của chính mình", () => {
  const lists = import.meta.glob<{ GET?: Handler }>([
    "/src/app/api/account/{documents,disputes,bookmarks,requests,consent,export}/route.ts",
  ]);

  it("có đủ các danh sách", () => {
    expect(Object.keys(lists)).toHaveLength(6);
  });

  it.each(Object.entries(lists))("%s chỉ đọc theo phiên", async (_, load) => {
    const { GET } = await load();
    if (GET === undefined) throw new Error("Thiếu GET");
    await call(GET, "GET").catch(() => undefined);
    expect(queries.length).toBeGreaterThan(0);
    for (const query of queries) {
      const owner = "(?:uploader_id|user_id|reporter_id|actor_id|id)";
      expect(isBoundToActor(query, owner)).toBe(true);
    }
  });

  it("sửa hồ sơ không nhận id hay vai của người khác", async () => {
    const send = (body: object) => call(accountRoute.PATCH, "PATCH", { body });
    expect((await send({ id: OWNER, cohort: "K71" })).status).toBe(400);
    expect((await send({ role: "admin" })).status).toBe(400);
    expect(queries).toEqual([]);
    expect((await send({ cohort: "K71" })).status).toBe(200);
    expect(queries).toHaveLength(1);
    expect(isBoundToActor(queries[0], "id")).toBe(true);
  });

  it("vé tải ảnh của người khác không dùng được", async () => {
    const started = await call(avatarRoute.POST, "POST", {
      as: OWNER,
      body: { filename: "anh.png", sizeBytes: 10 },
    });
    const { ticket } = (await started.json()) as { ticket: string };
    const response = await call(avatarConfirmRoute.POST, "POST", {
      body: { ticket },
    });
    expect(response.status).toBe(400);
    expect(storage.copyObjectAndCheck).not.toHaveBeenCalled();
  });
});
