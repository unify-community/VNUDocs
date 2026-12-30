import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/pg-proxy";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TERMS_VERSION } from "@/lib/legal";

const { queries, repository } = vi.hoisted(() => ({
  queries: [] as string[],
  repository: {
    findUser: vi.fn(),
    latestConsent: vi.fn(),
    updateAvatar: vi.fn(),
  },
}));
vi.mock("@/modules/user/user.repository", () => repository);
vi.mock("@/modules/auth/auth.service", () => ({
  session: async (req: Request) => req.headers.get("cookie"),
}));
vi.mock("@/lib/server/rate-limit", () => ({ rate: vi.fn() }));
vi.mock("@/lib/server/storage", () => ({ remove: vi.fn() }));
vi.mock("@/db", () => {
  const db = drizzle(async (sql) => {
    queries.push(sql);
    return { rows: [] };
  });
  const execute = async (query: SQL) => {
    const text = new PgDialect().sqlToQuery(query).sql;
    queries.push(text);
    const charts = { weeks: [], statuses: [], types: [], schools: [], top: [] };
    return {
      rows: [text.includes("json_agg") ? charts : { pendingDocuments: 0 }],
    };
  };
  return { db: Object.assign(db, { execute }) };
});

type Handler = (req: Request, ctx: unknown) => Promise<Response>;
type Route = Partial<
  Record<"GET" | "POST" | "PUT" | "PATCH" | "DELETE", Handler>
>;

const origin = "http://localhost:3000";
vi.stubEnv("BETTER_AUTH_URL", origin);
const ID = "0b8f7a52-3c1d-4e5f-8a9b-1c2d3e4f5a6b";

const files = await Promise.all(
  Object.entries(import.meta.glob<Route>("/src/app/api/admin/**/route.ts")).map(
    async ([path, load]): Promise<[string, Route]> => [path, await load()],
  ),
);
const reviewRoute = await import("@/app/api/documents/[id]/route");
const restoreRoute = await import("@/app/api/documents/[id]/restore/route");
const handlers: [string, string, Handler][] = [
  ...files.flatMap(([path, route]) =>
    (Object.entries(route) as [string, Handler][]).map(
      ([method, handler]): [string, string, Handler] => [
        method,
        path.slice("/src/app/api".length, -"/route.ts".length),
        handler,
      ],
    ),
  ),
  ["PATCH", "/documents/[id]", reviewRoute.PATCH as Handler],
  ["POST", "/documents/[id]/restore", restoreRoute.POST as Handler],
];
/** API chuyển hướng tới ảnh không trả dữ liệu nên kiểm tra riêng. */
const readers = handlers.filter(
  ([method, path]) => method === "GET" && !path.includes("/images/"),
);

const accepted = [
  { version: TERMS_VERSION, action: "accepted" },
  { version: TERMS_VERSION, action: "accepted" },
];
const locked = { level: "permanent", reason: "x", unlockAt: null };
function signInAs(user: object | undefined) {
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
  repository.latestConsent.mockResolvedValue(accepted);
}
const call = (
  handler: Handler,
  method: string,
  { path = "", isGuest = false } = {},
) =>
  handler(
    new Request(`${origin}/api${path}`, {
      method,
      headers: { origin, ...(!isGuest && { cookie: "an" }) },
      body: method === "GET" || method === "DELETE" ? undefined : "{}",
    }),
    { params: Promise.resolve({ id: ID, slug: "uet-cs1058", code: "UET" }) },
  );

beforeEach(() => {
  vi.clearAllMocks();
  queries.length = 0;
});

describe("quyền ở mọi API quản trị", () => {
  it("tìm thấy đủ các API", () => {
    expect(handlers.length).toBeGreaterThanOrEqual(16);
    expect(readers.map(([, path]) => path)).toContain("/admin/documents");
  });

  describe.each(handlers)("%s %s", (method, _, handler) => {
    it("khách bị từ chối trước khi đọc dữ liệu", async () => {
      signInAs(undefined);
      const response = await call(handler, method, { isGuest: true });
      expect(response.status).toBe(401);
      expect(queries).toEqual([]);
    });

    it.each([
      ["sinh viên", {}],
      ["sinh viên bị khóa", { lock: locked }],
      ["quản trị viên bị khóa", { role: "admin", lock: locked }],
    ])("%s bị từ chối trước khi đọc dữ liệu", async (_name, user) => {
      signInAs(user);
      const response = await call(handler, method);
      expect(response.status).toBe(403);
      expect(queries).toEqual([]);
      expect(repository.updateAvatar).not.toHaveBeenCalled();
    });

    it("quản trị viên qua được cửa quyền", async () => {
      signInAs({ role: "admin" });
      const response = await call(handler, method);
      expect([401, 403]).not.toContain(response.status);
    });
  });
});

describe("dữ liệu trả cho quản trị viên", () => {
  it.each(readers)("%s %s không đọc tên Google và khóa tệp", async (...row) => {
    signInAs({ role: "admin" });
    const [method, path, handler] = row;
    expect((await call(handler, method)).status).toBe(200);
    // Tổng dung lượng chỉ hỏi còn tệp hay không, không lấy khóa tệp ra.
    const sql = queries.join("\n").replace("object_key is not null", "");
    expect(sql).not.toMatch(/object_key|"(users|uploader|reporter)"\."name"/);
    // Chỉ trang gỡ bỏ cần email, để soạn thư báo cho người đăng.
    if (path !== "/admin/takedown") expect(sql).not.toContain('"email"');
  });

  const read = async (path: string, query = "") => {
    signInAs({ role: "admin" });
    const row = readers.find((item) => item[1] === path);
    if (row === undefined) throw new Error(`Thiếu ${path}`);
    const response = await call(row[2], "GET", { path: path + query });
    return { response, sql: queries.join("\n") };
  };

  it("hàng chờ duyệt: gửi trước đứng trước, có phân trang", async () => {
    const { sql } = await read("/admin/documents", "?limit=5&offset=10");
    expect(sql).toContain('order by "documents"."uploaded_at" asc');
    expect(sql).toMatch(/limit \$\d+ offset \$\d+$/);
  });

  it.each(["/admin/documents", "/admin/reports", "/admin/takedown"])(
    "%s nhận id để mở thẳng một việc",
    async (path) => {
      expect((await read(path, `?id=${ID}`)).response.status).toBe(200);
      expect((await read(path, "?id=sai")).response.status).toBe(400);
    },
  );

  it("tổng quan có số liệu và việc cần làm", async () => {
    const { response, sql } = await read("/admin/overview");
    expect(await response.json()).toEqual({
      pendingDocuments: 0,
      queue: { documents: [], reports: [], cases: [] },
    });
    expect(sql).not.toMatch(/"requester"|"evidence"/);
  });
});
