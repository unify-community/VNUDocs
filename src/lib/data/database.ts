import "server-only";
import {
  and,
  asc,
  desc,
  eq,
  isNotNull,
  min,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { PUBLIC_IDENTITY_TAG } from "../public-identity";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { db } from "@/db";
import { courseFamily } from "@/db/projections";
import { courses as c, documents as d, user } from "@/db/schema";
import {
  documentColumns,
  toSchool,
  uploader,
} from "@/modules/document/document.view";
import { voteCount } from "@/modules/interaction/vote-count";
import { leaderboard } from "@/modules/interaction/leaderboard";
import { catalogWindow, snapshots } from "../server/catalog-window";
import { readCatalog } from "@/modules/search/catalog";
import { cache } from "react";
import { filterCourses, type CourseFilters } from "../course-filters";
import type { DocumentGroup } from "../document-filters";
import { schools } from "../labels";
import { COURSES_PER_MONTH, RECENT_MONTHS } from "../new-documents";
import {
  getRankingTerm,
  getRankingTermKey,
  LEADERBOARD_SIZE,
  listRankingTerms,
  type LeaderboardEntry,
  type RankingTerm,
} from "../scoring";
import { normalizeText } from "../search";
import { listStudyTerms } from "../study-terms";
import type {
  Course,
  Document,
  DocumentFormat,
  DocumentType,
  School,
  Semester,
} from "../types";
import type {
  DocumentFilters,
  DocumentView,
  PublicProfile,
  SearchResults,
} from "./types";

// Nguồn thật, chỉ đọc. Mỗi hàm công khai chờ có yêu cầu rồi mới đọc, nên build
// không cần database. Hàm đọc bên trong được giữ tạm trong thời gian ngắn.

/**
 * Tài liệu bị ẩn phải biến mất trong 60 giây: tối đa 30 giây ở máy chủ cộng 30
 * giây ở trình duyệt.
 */
const SHORT = { stale: 30, revalidate: 15, expire: 30 };
/** Giới hạn của một sitemap là 50.000 địa chỉ, chừa chỗ cho trang môn học. */
const SITEMAP_DOCUMENTS = 45_000;

const semesters: readonly string[] = ["HK1", "HK2", "HK3", "HK4"];
const uuid = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;
const isPublished = eq(d.status, "published");
const newestFirst = [
  sql`coalesce(${d.approvedAt}, ${d.uploadedAt}) desc`,
  asc(d.id),
];

const getNow = () => new Date().toISOString();

type CourseRow = Awaited<ReturnType<typeof readCatalog>>[number];

const toCourse = (row: CourseRow): Course => ({
  scope: row.scope,
  slug: row.slug,
  code: row.code,
  name: row.name,
  credits: row.credits,
  semesters: row.semesters.filter((item) =>
    semesters.includes(item),
  ) as Semester[],
  school: toSchool(row.school),
  aliases: row.aliases as string[],
});

async function loadSnapshot() {
  const courses = (await readCatalog()).map(toCourse);
  return {
    courses,
    bySlug: new Map(courses.map((course) => [course.slug, course])),
    matches: catalogWindow<Course[]>(64, 10000),
  };
}
const snapshot = cache(() => snapshots.get("catalog", loadSnapshot));
const readCourses = async () => (await snapshot()).courses;
const coursesBySlug = async () => (await snapshot()).bySlug;
const matchingCourses = cache(async (query: string) => {
  const { courses, matches } = await snapshot();
  const load = async () => filterCourses(courses, { query });
  return query.length > 100 ? load() : matches.get(query, load);
});

export async function getCourses(
  filters: CourseFilters = {},
): Promise<Course[]> {
  await connection();
  const { query, ...rest } = filters;
  const courses = query?.trim()
    ? await matchingCourses(query)
    : await readCourses();
  return rest.school ? filterCourses(courses, rest) : courses;
}

export async function getSchoolsWithCourses(): Promise<School[]> {
  const available = new Set((await getCourses()).map(({ school }) => school));
  return schools.filter((school) => available.has(school));
}

export async function getCourseBySlug(slug: string): Promise<Course | null> {
  await connection();
  return (await coursesBySlug()).get(slug) ?? null;
}

async function readDocumentCounts(): Promise<Record<string, number>> {
  "use cache: remote";
  cacheLife(SHORT);
  const rows = await db
    .select({
      slug: sql<string>`member.slug`,
      count: sql<number>`count(*)::int`,
    })
    .from(d)
    .innerJoin(sql`courses origin`, sql`origin.slug=documents.course_slug`)
    .innerJoin(
      sql`courses member`,
      sql`member.code=origin.code and member.namespace=origin.namespace`,
    )
    .where(isPublished)
    .groupBy(sql`member.slug`);
  return Object.fromEntries(rows.map(({ slug, count }) => [slug, count]));
}

export async function getPublishedDocumentCounts() {
  await connection();
  return readDocumentCounts();
}

export async function getStudyTerms(): Promise<string[]> {
  await connection();
  return listStudyTerms(getNow());
}

/** Một câu truy vấn cho cả danh sách, gồm môn, nickname và số vote. */
function selectDocuments() {
  return db
    .select(documentColumns)
    .from(d)
    .innerJoin(c, eq(c.slug, d.courseSlug))
    .leftJoin(uploader, eq(uploader.id, d.uploaderId))
    .$dynamic();
}

type DocumentRow = Awaited<ReturnType<typeof selectDocuments>>[number];

async function toViews(rows: readonly DocumentRow[]): Promise<DocumentView[]> {
  const bySlug = await coursesBySlug();
  return rows.flatMap((row) => {
    const course = bySlug.get(row.courseSlug);
    // Môn vừa thêm có thể chưa có trong danh sách môn đang giữ tạm.
    if (course === undefined) return [];
    return {
      ...row,
      type: row.type as DocumentType,
      format: row.format as DocumentFormat,
      status: "published",
      uploadedAt: row.uploadedAt.toISOString(),
      approvedAt: row.approvedAt?.toISOString() ?? null,
      rejectedAt: null,
      rejectionReason: null,
      course,
    };
  });
}

/**
 * Điều kiện khớp từ khóa, giống `rankByRelevance`: khớp ở tên được 2 điểm, ở môn
 * học được 1 điểm. null khi từ khóa không có chữ hay số nào.
 */
async function matchQuery(query: string) {
  const needle = normalizeText(query);
  if (needle === "") return null;
  const slugs = (await matchingCourses(query)).map(({ slug }) => slug);
  // `needle` chỉ còn a-z, 0-9 và dấu cách nên không có ký tự đại diện của LIKE.
  const inTitle = sql`' ' || regexp_replace(vnu_fold(normalize(${d.title})), '[^a-z0-9]+', ' ', 'g') like ${`% ${needle}%`}`;
  return {
    where:
      slugs.length === 0
        ? inTitle
        : or(inTitle, sql`${c.slug} = any(${sql.param(slugs)}::text[])`),
    order: sql`case when ${inTitle} then 0 else 1 end`,
  };
}

const otherSchools = schools.filter((school) => school !== "OTHER");
const isSchool = (school: School) =>
  school === "OTHER"
    ? sql`${c.school} <> all(${sql.param(otherSchools)}::text[])`
    : eq(c.school, school);

async function readDocuments({
  courseSlug,
  query,
  type,
  studyTerm,
  school,
  sort = "newest",
  limit,
}: DocumentFilters): Promise<DocumentView[]> {
  "use cache";
  cacheLife(SHORT);
  cacheTag(PUBLIC_IDENTITY_TAG);
  const match = query === undefined ? undefined : await matchQuery(query);
  if (match === null) return [];
  const order: SQL[] = [];
  if (sort === "relevance" && match) order.push(match.order);
  if (sort !== "newest") order.push(sql`${voteCount(1)} desc`);
  const rows = selectDocuments()
    .where(
      and(
        isPublished,
        match?.where,
        courseSlug === undefined ? undefined : courseFamily(courseSlug),
        type && eq(d.type, type),
        studyTerm === undefined ? undefined : eq(d.studyTerm, studyTerm),
        school && isSchool(school),
      ),
    )
    .orderBy(...order, ...newestFirst);
  return toViews(await (limit === undefined ? rows : rows.limit(limit)));
}

// Share the bounded homepage result without persisting arbitrary search terms.
async function readNewest(limit: number) {
  "use cache: remote";
  cacheLife(SHORT);
  cacheTag(PUBLIC_IDENTITY_TAG);
  return toViews(
    await selectDocuments()
      .where(isPublished)
      .orderBy(...newestFirst)
      .limit(limit),
  );
}

export async function getDocuments(
  filters: DocumentFilters = {},
): Promise<DocumentView[]> {
  await connection();
  if (
    filters.sort === "newest" &&
    filters.limit &&
    filters.limit <= 30 &&
    Object.keys(filters).every((key) => key === "sort" || key === "limit")
  )
    return readNewest(filters.limit);
  return readDocuments(filters);
}

async function readDocumentGroups({
  courseSlug,
  query,
}: Pick<DocumentFilters, "courseSlug" | "query">): Promise<DocumentGroup[]> {
  "use cache";
  cacheLife(SHORT);
  const match = query === undefined ? undefined : await matchQuery(query);
  if (match === null) return [];
  const rows = await db
    .select({
      type: d.type,
      studyTerm: d.studyTerm,
      school: c.school,
      count: sql<number>`count(*)::int`,
    })
    .from(d)
    .innerJoin(c, eq(c.slug, d.courseSlug))
    .where(
      and(
        isPublished,
        match?.where,
        courseSlug === undefined ? undefined : courseFamily(courseSlug),
      ),
    )
    .groupBy(d.type, d.studyTerm, c.school);
  return rows.map(({ type, studyTerm, school, count }) => ({
    type: type as DocumentType,
    studyTerm,
    course: { school: toSchool(school) },
    count,
  }));
}

export async function getDocumentGroups(
  filters: Pick<DocumentFilters, "courseSlug" | "query"> = {},
): Promise<DocumentGroup[]> {
  await connection();
  return readDocumentGroups(filters);
}

async function readRecentDocuments(
  type: DocumentType | undefined,
): Promise<DocumentView[]> {
  "use cache: remote";
  cacheLife(SHORT);
  cacheTag(PUBLIC_IDENTITY_TAG);
  // Tháng được chọn từ mọi loại tài liệu, rồi mới lọc theo loại.
  const recent = sql`(
    with published as (
      select id, course_slug, type, approved_at,
        date_trunc('month', approved_at at time zone 'Asia/Ho_Chi_Minh') as month
      from documents where status = 'published' and approved_at is not null
    ), months as (
      select distinct month from published order by month desc limit ${RECENT_MONTHS}
    ), latest as (
      select distinct on (month, course_slug) id, month, approved_at
      from published join months using (month)
      where ${type === undefined ? sql`true` : sql`type = ${type}`}
      order by month, course_slug, approved_at desc, id
    ), ranked as (
      select id, row_number() over (
        partition by month order by approved_at desc, id
      ) as place from latest
    )
    select id from ranked where place <= ${COURSES_PER_MONTH}
  )`;
  return toViews(
    await selectDocuments()
      .where(and(isPublished, sql`${d.id} in ${recent}`))
      .orderBy(...newestFirst),
  );
}

export async function getRecentDocuments(
  type?: DocumentType,
): Promise<DocumentView[]> {
  await connection();
  return readRecentDocuments(type);
}

async function readDocumentDates() {
  "use cache";
  cacheLife(SHORT);
  const rows = await db
    .select({ id: d.id, approvedAt: d.approvedAt })
    .from(d)
    .where(isPublished)
    .orderBy(desc(d.approvedAt), asc(d.id))
    .limit(SITEMAP_DOCUMENTS);
  return rows.map(({ id, approvedAt }) => ({
    id,
    approvedAt: approvedAt?.toISOString() ?? null,
  }));
}

export async function getPublishedDocumentDates() {
  await connection();
  return readDocumentDates();
}

async function readDocument(id: string): Promise<DocumentView | null> {
  "use cache";
  cacheLife(SHORT);
  cacheTag(PUBLIC_IDENTITY_TAG);
  const rows = await selectDocuments().where(and(isPublished, eq(d.id, id)));
  return (await toViews(rows))[0] ?? null;
}

export async function getDocumentById(
  id: string,
): Promise<DocumentView | null> {
  await connection();
  // Postgres báo lỗi khi so cột uuid với chuỗi sai dạng.
  return uuid.test(id) ? readDocument(id.toLowerCase()) : null;
}

async function readProfile(id: string): Promise<PublicProfile | null> {
  "use cache";
  cacheLife(SHORT);
  cacheTag(PUBLIC_IDENTITY_TAG);
  // Không đọc cột name và image: đó là tên và ảnh của tài khoản Google.
  const [row] = await db
    .select({
      id: user.id,
      nickname: user.nickname,
      avatarUrl: user.avatarUrl,
      school: user.school,
    })
    .from(user)
    .where(and(eq(user.id, id), eq(user.showOnLeaderboard, true)));
  if (!row?.nickname || row.school === null) return null;
  return { ...row, nickname: row.nickname, school: toSchool(row.school) };
}

export async function getUploader({
  uploaderId,
}: Pick<Document, "uploaderId">): Promise<PublicProfile | null> {
  await connection();
  return uploaderId === null ? null : readProfile(uploaderId);
}

async function readRelated(id: string, limit: number): Promise<DocumentView[]> {
  "use cache";
  cacheLife(SHORT);
  cacheTag(PUBLIC_IDENTITY_TAG);
  const current = await readDocument(id);
  if (current === null) return [];
  const { slug, name, school } = current.course;
  const isSameCourse = eq(c.slug, slug);
  return toViews(
    await selectDocuments()
      .where(
        and(
          isPublished,
          ne(d.id, id),
          or(
            courseFamily(slug),
            and(
              ne(c.school, school),
              sql`vnu_fold(${c.name}) = vnu_fold(${name})`,
            ),
          ),
        ),
      )
      .orderBy(sql`${isSameCourse} desc`, ...newestFirst)
      .limit(limit),
  );
}

export async function getRelatedDocuments(
  id: string,
  limit = 6,
): Promise<DocumentView[]> {
  await connection();
  return uuid.test(id) ? readRelated(id.toLowerCase(), limit) : [];
}

export async function searchAll(
  query: string,
  filters: Omit<DocumentFilters, "query" | "courseSlug"> = {},
): Promise<SearchResults> {
  if (query.trim() === "") return { courses: [], documents: [] };
  const [courses, documents] = await Promise.all([
    getCourses({ school: filters.school, query }),
    getDocuments({ sort: "relevance", ...filters, query }),
  ]);
  return { courses, documents };
}

export async function getCurrentRankingTerm(): Promise<RankingTerm> {
  await connection();
  return getRankingTerm(getNow());
}

async function readFirstApproval(): Promise<string | null> {
  "use cache: remote";
  cacheLife(SHORT);
  const [row] = await db
    .select({ first: min(d.approvedAt) })
    .from(d)
    .where(and(isPublished, isNotNull(d.approvedAt)));
  return row?.first?.toISOString() ?? null;
}

export async function getRankingTerms(): Promise<RankingTerm[]> {
  await connection();
  const now = getNow();
  return listRankingTerms((await readFirstApproval()) ?? now, now);
}

async function readLeaderboard(term: string): Promise<LeaderboardEntry[]> {
  "use cache: remote";
  cacheLife(SHORT);
  cacheTag(PUBLIC_IDENTITY_TAG);
  const search = new URLSearchParams({
    term,
    limit: String(LEADERBOARD_SIZE),
  });
  // Dùng lại đúng câu truy vấn của API, máy chủ không gọi mạng tới chính nó.
  const { entries } = await leaderboard(
    new Request(`http://localhost/api/leaderboard?${search}`),
  );
  return (entries as unknown as LeaderboardEntry[]).map((entry) => ({
    rank: entry.rank,
    userId: entry.userId,
    nickname: entry.nickname,
    avatarUrl: entry.avatarUrl,
    school: toSchool(entry.school),
    points: entry.points,
  }));
}

export async function getLeaderboard({
  term,
}: { term?: RankingTerm } = {}): Promise<LeaderboardEntry[]> {
  await connection();
  return readLeaderboard(getRankingTermKey(term ?? getRankingTerm(getNow())));
}

// Trang chủ chỉ cần 5 môn mỗi trường. Trang Tài liệu mới lấy đủ các môn đạt ngưỡng.
export async function getDemand(view: "top" | "all" = "top") {
  "use cache: remote";
  cacheTag("course-demand");
  cacheLife({ stale: 60, revalidate: 300, expire: 600 });
  const result = await db.execute<{
    slug: string;
    name: string;
    school: string;
    code: string;
    count: number;
  }>(sql`
    WITH totals AS (
      SELECT CASE WHEN c.scope='VNU_COMMON' THEN 'VNU' ELSE c.school END AS school,
             c.code, CASE WHEN c.scope='VNU_COMMON' THEN NULL ELSE c.slug END AS origin,
             min(c.slug) AS fallback, count(distinct r.user_id)::int AS count,
             max(r.created_at) AS latest
      FROM document_requests r JOIN course_listing c ON c.slug=r.course_slug
      WHERE r.created_at >= now() - interval '30 days'
      GROUP BY 1,2,3
      HAVING count(distinct r.user_id) >= 10
    ), ranked AS (
      SELECT *,row_number() OVER (PARTITION BY school ORDER BY count DESC,latest DESC,code,fallback) AS position
      FROM totals
    )
    SELECT c.slug,c.name,t.school,t.code,t.count
    FROM ranked t
    JOIN course_listing c ON c.slug=coalesce(t.origin,
      (SELECT v.slug FROM course_listing v WHERE v.school='VNU' AND v.code=t.code AND v.scope='VNU_COMMON' ORDER BY v.slug LIMIT 1),t.fallback)
    ${view === "top" ? sql`WHERE position <= 5` : sql.empty()}
    ORDER BY t.count DESC,t.latest DESC,t.code,c.slug
  `);
  return result.rows.map((row) => ({ ...row, school: toSchool(row.school) }));
}
