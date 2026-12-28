import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, expect, it, vi } from "vitest";
import { db } from "@/db";
import {
  aliases,
  categories,
  courses,
  documents,
  schools,
  user,
  votes,
} from "@/db/schema";
import * as data from "./database";

// Chạy với PostgreSQL thật như flow.test.ts, trong một database riêng để hai tệp
// không giẫm lên nhau khi chạy cùng lúc.
const DATABASE = "vnudocs_data_test";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => undefined }));
vi.mock("next/cache", () => ({ cacheLife: () => undefined }));
vi.mock("@/db", async () => {
  const { drizzle } = await import("drizzle-orm/node-postgres");
  const { Pool } = await import("pg");
  const url = process.env.VNU_TEST_URL;
  if (url === undefined) return { db: null };
  const admin = new Pool({ connectionString: url });
  await admin.query(`drop database if exists ${DATABASE}`);
  await admin.query(`create database ${DATABASE}`);
  await admin.end();
  const own = new URL(url);
  own.pathname = `/${DATABASE}`;
  return { db: drizzle(new Pool({ connectionString: own.href })) };
});

afterAll(async () => {
  if (process.env.VNU_TEST_URL) await db.$client.end();
});

const toId = (index: number) =>
  `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`;
const getIds = (items: readonly { id: string }[]) => items.map(({ id }) => id);

it.runIf(process.env.VNU_TEST_URL)(
  "đọc dữ liệu công khai từ PostgreSQL",
  async () => {
    const folder = path.join(process.cwd(), "src", "db", "migrations");
    const files = readdirSync(folder).filter((name) => name.endsWith(".sql"));
    for (const file of files.toSorted()) {
      await db.$client.query(readFileSync(path.join(folder, file), "utf8"));
    }

    // Kho vừa mở, chưa có gì.
    expect(await data.getCourses()).toEqual([]);
    expect(await data.getDocuments()).toEqual([]);
    expect(await data.getRecentDocuments()).toEqual([]);
    expect(await data.getDocumentGroups()).toEqual([]);
    expect(await data.getPublishedDocumentDates()).toEqual([]);
    expect(await data.getLeaderboard()).toEqual([]);
    expect(await data.getRankingTerms()).toHaveLength(1);

    await db.insert(schools).values([
      { code: "UET", name: "ĐH Công nghệ" },
      { code: "HUS", name: "ĐH Khoa học Tự nhiên" },
      { code: "MOI", name: "Trường mới" },
    ]);
    await db.insert(categories).values([
      { type: "exam", label: "Đề thi" },
      { type: "note", label: "Ghi chú" },
    ]);
    const course = { credits: 3, semesters: ["HK1"] };
    await db.insert(courses).values([
      { ...course, slug: "uet-db", code: "DB", name: "Cơ sở dữ liệu", school: "UET" },
      { ...course, slug: "hus-db", code: "HDB", name: "Cơ sở dữ liệu", school: "HUS" },
      { ...course, slug: "moi-toan", code: "T", name: "Toán", school: "MOI" },
    ]);
    await db.insert(aliases).values({ courseSlug: "uet-db", alias: "CSDL" });
    const account = { emailVerified: true, school: "UET" };
    await db.insert(user).values([
      {
        ...account,
        id: "an",
        name: "Tên Google",
        email: "an@vnu.edu.vn",
        nickname: "An",
        showOnLeaderboard: true,
      },
      { ...account, id: "binh", name: "B", email: "b@vnu.edu.vn", nickname: "Bình" },
    ]);

    const minute = 60 * 1000;
    const day = 24 * 60 * minute;
    const now = Date.now();
    const toDocument = (
      index: number,
      values: Partial<typeof documents.$inferInsert>,
    ): typeof documents.$inferInsert => ({
      id: toId(index),
      title: `Đề thi số ${index}`,
      courseSlug: "uet-db",
      type: "exam",
      uploaderId: "an",
      studyTerm: "2025-2026 HK1",
      sizeBytes: 1000,
      format: "pdf",
      extension: "pdf",
      mime: "application/pdf",
      objectKey: `bi-mat/${index}`,
      status: "published",
      uploadedAt: new Date(now - 500 * day),
      approvedAt: new Date(now - index * minute),
      ...values,
    });
    await db.insert(documents).values([
      toDocument(1, {}),
      toDocument(2, { type: "note", title: "Vở ghi SQL" }),
      toDocument(3, { courseSlug: "hus-db", uploaderId: null }),
      toDocument(4, { courseSlug: "moi-toan", title: "Đại số", studyTerm: null }),
      toDocument(5, { status: "hidden" }),
      toDocument(6, { status: "removed" }),
      toDocument(7, { status: "pending", approvedAt: null }),
      toDocument(400, {
        title: "Đề cũ",
        approvedAt: new Date(now - 400 * day),
      }),
    ]);
    await db
      .insert(votes)
      .values({ userId: "binh", documentId: toId(2), value: 1 });

    const all = await data.getDocuments();
    expect(getIds(all)).toEqual([1, 2, 3, 4, 400].map(toId));
    expect(all[2].uploaderNickname).toBeNull();
    expect(all[0]).toMatchObject({ uploaderNickname: "An", extension: "pdf" });
    expect(JSON.stringify(all)).not.toMatch(/Tên Google|@vnu|bi-mat/);
    // Trường chưa có tên trên giao diện nằm ở mục trường khác.
    expect(getIds(await data.getDocuments({ school: "OTHER" }))).toEqual([
      toId(4),
    ]);
    expect(getIds(await data.getDocuments({ sort: "upvotes" }))[0]).toBe(
      toId(2),
    );
    expect(getIds(await data.getDocuments({ limit: 2 }))).toHaveLength(2);
    expect(
      getIds(await data.getDocuments({ type: "note", courseSlug: "uet-db" })),
    ).toEqual([toId(2)]);
    expect(await data.getPublishedDocumentCounts()).toEqual({
      "uet-db": 3,
      "hus-db": 1,
      "moi-toan": 1,
    });

    // Khớp ở tên đứng trước khớp ở môn, không dấu và tên tắt đều tìm được.
    const byAlias = await data.searchAll("csdl");
    expect(byAlias.courses[0]?.slug).toBe("uet-db");
    expect(getIds(byAlias.documents)).toContain(toId(1));
    const byTitle = await data.searchAll("dai so");
    expect(getIds(byTitle.documents)).toEqual([toId(4)]);
    expect((await data.searchAll("%")).documents).toEqual([]);
    const groups = await data.getDocumentGroups({ query: "de" });
    expect(groups.reduce((sum, { count }) => sum + count, 0)).toBe(
      (await data.getDocuments({ query: "de" })).length,
    );

    const related = await data.getRelatedDocuments(toId(1));
    expect(getIds(related)).toEqual([2, 400, 3].map(toId));
    expect(getIds(await data.getRecentDocuments())).toContain(toId(1));
    expect(getIds(await data.getRecentDocuments("note"))).toEqual([toId(2)]);

    for (const index of [5, 6, 7, 99]) {
      expect(await data.getDocumentById(toId(index))).toBeNull();
    }
    expect(await data.getUploader({ uploaderId: "an" })).toEqual({
      id: "an",
      nickname: "An",
      avatarUrl: null,
      school: "UET",
    });
    const terms = await data.getRankingTerms();
    expect(terms.length).toBeGreaterThan(1);
    const [first] = await data.getLeaderboard();
    expect(first).toMatchObject({ rank: 1, userId: "an", school: "UET" });
  },
  60_000,
);
