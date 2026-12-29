import { eq } from "drizzle-orm";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, expect, it, vi } from "vitest";
import { insertOfferings } from "@/db/offerings";
import { db } from "@/db";
import {
  aliases,
  categories,
  consents,
  courseSemesters,
  documents,
  requests,
  schools,
  user,
  votes,
} from "@/db/schema";
import { resetCourseSnapshot } from "../server/catalog-window";
import * as data from "./database";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => undefined }));
vi.mock("next/cache", () => ({
  cacheLife: () => undefined,
  cacheTag: () => undefined,
}));
vi.mock("@/db", async () => {
  const { drizzle } = await import("drizzle-orm/node-postgres");
  const { Pool } = await import("pg");
  const url = process.env.VNU_TEST_URL;
  if (url === undefined) return { db: null };
  // Khởi tạo ngay trong factory vì Vitest đưa vi.mock lên trước các import.
  // Dùng database riêng để không ghi đè dữ liệu của flow.test.ts.
  const DATABASE = "vnudocs_data_test";
  const admin = new Pool({ connectionString: url });
  try {
    await admin.query(`drop database if exists ${DATABASE}`);
    await admin.query(`create database ${DATABASE}`);
  } finally {
    await admin.end();
  }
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
      if (file === "0006_shared_courses.sql") {
        const client = await db.$client.connect();
        try {
          await client.query("begin");
          await client.query(`
            insert into schools(code) values ('UET'),('HUS'),('MOI');
            insert into courses(slug,school,code,name,credits) values
            ('old','UET','PHI1006','Triết học Mác - Lênin',3),
            ('hus','HUS','PHI1006','Triết học Mác – Lênin',4),
            ('different','MOI','PHI1006','Khác',2);
            insert into course_semesters values ('old',1,'HK2');
          `);
          await client.query(readFileSync(path.join(folder, file), "utf8"));
          const { rows } = await client.query(
            "select slug,scope,credits from course_listing order by slug",
          );
          expect(rows).toEqual([
            { slug: "different", scope: "SCHOOL_SPECIFIC", credits: 2 },
            { slug: "hus", scope: "VNU_COMMON", credits: 4 },
            { slug: "old", scope: "VNU_COMMON", credits: 3 },
            { slug: "vnu-phi1006", scope: "VNU_COMMON", credits: 3 },
          ]);
          expect(
            (
              await client.query(
                "select semester from course_semesters where course_slug='old'",
              )
            ).rows,
          ).toEqual([{ semester: "HK2" }]);
          expect(
            (
              await client.query(
                "select alias from course_aliases where course_slug='old'",
              )
            ).rows,
          ).toEqual([{ alias: "Triết học Mác - Lênin" }]);
        } finally {
          await client.query("rollback");
          client.release();
        }
      }
      if (file === "0005_bcnf.sql") {
        const client = await db.$client.connect();
        try {
          await client.query("BEGIN");
          await client.query(`
            insert into schools(code) values ('OLD');
            insert into categories(type) values ('note');
            insert into courses(slug,code,name,school,credits,semesters)
              values ('legacy','CS','CS','OLD',3,array['HK2','HK1']);
            insert into documents(title,course_slug,type,size_bytes,format,extension,mime)
              values ('legacy','legacy','note',123,'markdown','md','text/plain');
            insert into consent_logs(doc_type,version,purpose,action)
              values ('privacy','legacy','prior purpose','accepted');
            insert into takedown_requests(document_id,track,requester_type,requester,reason,evidence)
              select id,'A','other','{}','test',array['b','a','b'] from documents;
          `);
          await client.query(readFileSync(path.join(folder, file), "utf8"));
          const { rows } = await client.query(`
            select f.format,m.mime,v.purpose,
              array(select semester from course_semesters order by position) as semesters,
              array(select evidence from takedown_evidence order by position) as evidence
            from documents join file_extensions f using(extension)
            join document_formats m using(format)
            cross join consent_logs l join consent_versions v using(doc_type,version)
          `);
          expect(rows).toEqual([
            {
              format: "markdown",
              mime: "text/plain",
              purpose: "prior purpose",
              semesters: ["HK2", "HK1"],
              evidence: ["b", "a", "b"],
            },
          ]);
        } finally {
          await client.query("ROLLBACK");
          client.release();
        }
      }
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
    const course = { credits: 3 };
    await db.transaction((tx) =>
      insertOfferings(tx, [
        {
          ...course,
          slug: "uet-db",
          code: "DB",
          name: "Cơ sở dữ liệu",
          school: "UET",
        },
        {
          ...course,
          slug: "hus-db",
          code: "HDB",
          name: "Cơ sở dữ liệu",
          school: "HUS",
        },
        { ...course, slug: "moi-toan", code: "T", name: "Toán", school: "MOI" },
      ]),
    );
    await db.insert(courseSemesters).values(
      ["uet-db", "hus-db", "moi-toan"].map((courseSlug) => ({
        courseSlug,
        semester: "HK1",
        position: 1,
      })),
    );
    await db.insert(aliases).values({ courseSlug: "uet-db", alias: "CSDL" });
    resetCourseSnapshot();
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
      {
        ...account,
        id: "binh",
        name: "B",
        email: "b@vnu.edu.vn",
        nickname: "Bình",
      },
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
      extension: "pdf",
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
      toDocument(4, {
        courseSlug: "moi-toan",
        title: "Đại số",
        studyTerm: null,
      }),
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
    // Bài của người đã xóa tài khoản còn bản ghi cam kết, bài của nhóm thì không.
    await db.insert(consents).values({
      documentId: toId(3),
      docType: "upload_commitment",
      version: "v1.0",
      action: "accepted",
    });

    const all = await data.getDocuments();
    expect(getIds(all)).toEqual([1, 2, 3, 4, 400].map(toId));
    expect(all[2].uploaderNickname).toBeNull();
    await db
      .update(documents)
      .set({ uploaderId: null })
      .where(eq(documents.id, toId(400)));
    expect(await data.getDocumentById(toId(400))).toMatchObject({
      uploaderId: null,
      uploaderNickname: "Admin VNUDocs",
    });
    await db
      .update(documents)
      .set({ uploaderId: "an" })
      .where(eq(documents.id, toId(400)));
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

    await db
      .update(user)
      .set({ showOnLeaderboard: false })
      .where(eq(user.id, "an"));
    expect(await data.getUploader({ uploaderId: "an" })).toBeNull();
    expect(await data.getDocumentById(all[0].id)).toMatchObject({
      uploaderId: null,
      uploaderNickname: "Người dùng ẩn danh",
    });
    await db
      .update(user)
      .set({ showOnLeaderboard: true })
      .where(eq(user.id, "an"));
    expect(await data.getDocumentById(all[0].id)).toMatchObject({
      uploaderId: "an",
      uploaderNickname: "An",
    });
    const common = {
      name: "Triết học Mác – Lênin",
      code: "PHI1006",
      credits: 3,
    };
    await db.transaction((tx) =>
      insertOfferings(
        tx,
        [
          { ...common, school: "UET", slug: "phi1006" },
          { ...common, school: "HUS", slug: "hus-phi1006", credits: 4 },
          { ...common, school: "MOI", slug: "local-phi1006", name: "Khác" },
        ],
        true,
      ),
    );
    await db
      .insert(documents)
      .values(
        ["phi1006", "hus-phi1006", "local-phi1006"].map((courseSlug, i) =>
          toDocument(500 + i, { courseSlug }),
        ),
      );
    resetCourseSnapshot();
    expect(await data.getCourseBySlug("hus-phi1006")).toMatchObject({
      scope: "VNU_COMMON",
      credits: 4,
    });
    expect(getIds(await data.getDocuments({ courseSlug: "phi1006" }))).toEqual([
      toId(500),
      toId(501),
    ]);
    expect(
      getIds(await data.getDocuments({ courseSlug: "phi1006", school: "HUS" })),
    ).toEqual([toId(501)]);
    expect(await data.getPublishedDocumentCounts()).toMatchObject({
      phi1006: 2,
      "hus-phi1006": 2,
      "local-phi1006": 1,
    });
    expect(
      await data.getDocumentGroups({ courseSlug: "phi1006" }),
    ).toHaveLength(2);

    const students = Array.from({ length: 12 }, (_, i) => ({
      id: "demand" + i,
      name: "Student",
      email: "demand" + i + "@vnu.edu.vn",
      emailVerified: true,
    }));
    await db.insert(user).values(students);
    await db.insert(requests).values(
      students.flatMap(({ id }, i) => [
        { userId: id, courseSlug: "uet-db" },
        {
          userId: id,
          courseSlug: "hus-db",
          createdAt: i < 9 ? new Date() : new Date(now - 31 * day),
        },
        { userId: id, courseSlug: i < 6 ? "phi1006" : "hus-phi1006" },
        ...(i === 0 ? [{ userId: id, courseSlug: "hus-phi1006" }] : []),
      ]),
    );
    const board = await data.getDemand();
    expect(board).toHaveLength(2);
    expect(board).toContainEqual(
      expect.objectContaining({ school: "VNU", count: 12 }),
    );
    expect(board).toContainEqual(
      expect.objectContaining({ slug: "uet-db", count: 12 }),
    );
    await db.insert(requests).values({ userId: "an", courseSlug: "hus-db" });
    expect(await data.getDemand()).toContainEqual(
      expect.objectContaining({ slug: "hus-db", count: 10 }),
    );
    const extra = Array.from({ length: 5 }, (_, i) => ({
      ...course,
      slug: "demand-" + i,
      code: "DEM" + i,
      name: "Demand " + i,
      school: "UET",
    }));
    await db.transaction((tx) => insertOfferings(tx, extra));
    await db.insert(requests).values(
      extra.flatMap(({ slug }, i) =>
        students.slice(0, 11).map(({ id }) => ({
          userId: id,
          courseSlug: slug,
          createdAt: new Date(now - (i + 1) * day),
        })),
      ),
    );
    const ranked = await data.getDemand();
    expect(ranked.filter((x) => x.school === "UET").map((x) => x.slug)).toEqual(
      ["uet-db", "demand-0", "demand-1", "demand-2", "demand-3"],
    );
    expect(ranked.some((x) => x.school === "HUS")).toBe(true);
    const fullBoard = await data.getDemand("all");
    expect(fullBoard).toContainEqual(
      expect.objectContaining({ slug: "hus-db", count: 10 }),
    );
    expect(
      fullBoard.filter((x) => x.school === "UET").map((x) => x.slug),
    ).toEqual([
      "uet-db",
      "demand-0",
      "demand-1",
      "demand-2",
      "demand-3",
      "demand-4",
    ]);
  },
  60_000,
);
