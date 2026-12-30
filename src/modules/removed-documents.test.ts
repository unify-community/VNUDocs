import { getTableColumns } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pg-proxy";
import { beforeEach, expect, it, vi } from "vitest";
import { takedowns } from "@/db/schema";

const { queries, answers } = vi.hoisted(() => ({
  queries: [] as { sql: string; params: unknown[] }[],
  /** Câu lệnh chứa chuỗi này thì trả về các dòng này. */
  answers: new Map<string, unknown[][]>(),
}));
vi.mock("@/db", () => {
  const db = drizzle(async (sql, params) => {
    queries.push({ sql, params });
    const found = [...answers].find(([part]) => sql.includes(part));
    return { rows: found?.[1] ?? [] };
  });
  return {
    db: Object.assign(db, {
      transaction: (run: (tx: typeof db) => unknown) => run(db),
    }),
  };
});
const { applyTakedownAction } = await import("./takedown/takedown.repository");
const { deleteAccountData } = await import("./user/user.repository");
const { updateCourse } = await import("./admin/admin.repository");

const documentUpdates = () =>
  queries.filter(({ sql }) => sql.startsWith('update "documents"'));

beforeEach(() => {
  queries.length = 0;
  answers.clear();
});

it("tạm ẩn theo hồ sơ thứ hai không đụng tới bài đã gỡ hẳn", async () => {
  const row: Partial<Record<string, unknown>> = {
    id: "ho-so",
    documentId: "bai",
    track: "B",
    requesterType: "rights_holder",
    reason: "Bản quyền",
    status: "received",
    receivedAt: "2026-12-01 00:00:00+00",
  };
  answers.set('from "takedown_requests" where', [
    Object.keys(getTableColumns(takedowns)).map((key) => row[key] ?? null),
  ]);
  await applyTakedownAction("ho-so", "admin", "hide");
  const [hide] = documentUpdates();
  expect(hide.params).toContain("hidden");
  expect(hide.sql).toMatch(/where .*"status" <> \$\d+/);
  expect(hide.params.at(-1)).toBe("removed");
});

it.each(["delete", "anonymize"] as const)(
  "xóa tài khoản kiểu %s không đưa bài đã gỡ hẳn về tạm ẩn",
  async (mode) => {
    answers.set('select "avatar_key"', [[null, "an@vnu.edu.vn", null]]);
    await deleteAccountData("an", mode, async () => {});
    const [detach, hide] = documentUpdates();
    // Bài đã gỡ được tách khỏi người đăng trước, nên lệnh ẩn không còn gặp nó.
    expect(detach.sql).toMatch(/set "uploader_id" = \$1 where/);
    expect(detach.params).toEqual([null, "an", "removed"]);
    expect(hide.params).toContain("hidden");
    expect(hide.sql).toMatch(/"uploader_id" = \$\d+/);
  },
);

it("đổi mã môn trùng với môn khác cùng trường thì báo môn đã có", async () => {
  const course = (slug: string, code: string) => [
    slug,
    code,
    "Giải tích",
    "HUS",
    3,
    "SCHOOL_SPECIFIC",
  ];
  answers.set("for update", [course("hus-mat101", "MAT101")]);
  answers.set('"course_listing"."school" = ', [["hus-mat102"]]);
  await expect(updateCourse("hus-mat101", { code: "MAT102" })).rejects.toThrow(
    "COURSE_EXISTS",
  );
  expect(queries.some(({ sql }) => sql.startsWith("update"))).toBe(false);
});
