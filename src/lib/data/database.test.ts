import { resetCourseSnapshot } from "../server/catalog-window";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/pg-proxy";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getCourses,
  getDocumentById,
  getDocumentGroups,
  getDocuments,
  getLeaderboard,
  getRankingTerms,
  getRecentDocuments,
  getRelatedDocuments,
  getUploader,
  searchAll,
} from "./database";

// Database giả: ghi lại câu truy vấn và trả các dòng dựng sẵn. Kết quả thật của
// từng câu được thử với PostgreSQL trong database.flow.test.ts.
const { queries, connection, respond } = vi.hoisted(() => ({
  queries: [] as { sql: string; params: unknown[] }[],
  connection: vi.fn(async () => undefined),
  respond: { rows: (): unknown[][] => [] } as {
    rows: (sql: string) => unknown[][];
  },
}));
vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection }));
vi.mock("next/cache", () => ({
  cacheLife: () => undefined,
  cacheTag: () => undefined,
}));
vi.mock("@/db", () => {
  const db = drizzle(async (sql, params) => {
    queries.push({ sql, params });
    return { rows: respond.rows(sql) };
  });
  // Trình điều khiển giả trả thẳng mảng dòng, còn bản thật trả { rows }.
  const execute = async (query: SQL) => {
    queries.push(new PgDialect().sqlToQuery(query));
    return { rows: [] };
  };
  return { db: Object.assign(db, { execute }) };
});

const ID = "0b8f7a52-3c1d-4e5f-8a9b-1c2d3e4f5a6b";
const isDocumentQuery = (sql: string) => sql.includes('"documents"."title"');
const getDocumentQuery = () =>
  queries.find(({ sql }) => isDocumentQuery(sql)) ?? { sql: "", params: [] };

beforeEach(() => {
  resetCourseSnapshot();
  queries.length = 0;
  connection.mockClear();
  respond.rows = () => [];
});

describe("nguồn thật", () => {
  it("chờ có yêu cầu rồi mới đọc database", async () => {
    connection.mockRejectedValueOnce(new Error("đang build"));
    await expect(getDocuments()).rejects.toThrow("đang build");
    expect(queries).toEqual([]);
  });

  it("lỗi database được ném ra, không trả dữ liệu khác", async () => {
    respond.rows = () => {
      throw new Error("mất kết nối");
    };
    await expect(getCourses()).rejects.toThrow();
    await expect(getDocuments()).rejects.toThrow();
  });

  it("lọc, sắp xếp và giới hạn trong một câu truy vấn", async () => {
    await getDocuments({
      courseSlug: "uet-cs1058",
      type: "exam",
      studyTerm: "2026-2027 HK1",
      school: "UET",
      sort: "upvotes",
      limit: 20,
    });
    const { sql, params } = getDocumentQuery();
    expect(queries.filter(({ sql }) => isDocumentQuery(sql))).toHaveLength(1);
    expect(params).toEqual(
      expect.arrayContaining([
        "published",
        "uet-cs1058",
        "exam",
        "2026-2027 HK1",
        "UET",
        20,
      ]),
    );
    expect(sql).toMatch(/order by [^]*votes[^]* desc[^]* limit /);
  });

  it("không đọc email, tên Google hay objectKey", async () => {
    await getDocuments();
    await getUploader({ uploaderId: "u1" });
    await getDocumentById(ID);
    for (const { sql } of queries) {
      expect(sql).not.toMatch(/"email"|"name" from "users"|object_key/);
      expect(sql).not.toMatch(/"users"\."(name|image)"/);
      expect(sql).not.toMatch(/"uploader"\."(name|email|image)"/);
    }
  });

  it("mã tài liệu sai dạng thì là không tìm thấy, không gọi database", async () => {
    expect(await getDocumentById("tai-lieu-mau-01")).toBeNull();
    expect(await getRelatedDocuments("' or 1=1")).toEqual([]);
    expect(queries).toEqual([]);
  });

  it("từ khóa chỉ có ký hiệu thì không khớp gì", async () => {
    for (const query of ["%", "_", "\\", "   "]) {
      expect(await searchAll(query)).toEqual({ courses: [], documents: [] });
    }
    expect(queries.some(({ sql }) => isDocumentQuery(sql))).toBe(false);
  });

  it("từ khóa được bỏ dấu và truyền bằng tham số", async () => {
    await getDocuments({ query: "Đề THI", sort: "relevance" });
    expect(getDocumentQuery().params).toContain("% de thi%");
  });

  it("kho trống thì mọi hàm trả danh sách trống", async () => {
    expect(await getCourses()).toEqual([]);
    expect(await getDocuments()).toEqual([]);
    expect(await getDocumentGroups()).toEqual([]);
    expect(await getRecentDocuments("exam")).toEqual([]);
    expect(await getRankingTerms()).toHaveLength(1);
    expect(await getUploader({ uploaderId: null })).toBeNull();
  });

  it("người đăng chưa thiết lập hồ sơ thì không có trang riêng", async () => {
    respond.rows = () => [["u1", null, null, null]];
    expect(await getUploader({ uploaderId: "u1" })).toBeNull();
  });

  it("bảng xếp hạng lấy tối đa 100 người của đúng kỳ", async () => {
    await getLeaderboard({ term: { year: 2026, half: 2 } });
    const { params } = queries[0];
    expect(params).toContain(100);
    expect(params).toContain("2026-06-30T17:00:00.000Z");
  });
});
