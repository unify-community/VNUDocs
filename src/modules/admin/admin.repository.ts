import { getRankingTerm, getRankingTermKey } from "@/lib/scoring";
import { termTotals } from "@/modules/interaction/term-totals";
import { and, desc, eq, isNotNull, ne, sql } from "drizzle-orm";
import { jsonList as list, vnTime as day } from "@/db/report-sql";
import { semesterRows } from "@/db/projections";
import { insertOfferings } from "@/db/offerings";
import { schoolCourses, courseDefinitions, courseSemesters } from "@/db/schema";
import { db } from "@/db";
import {
  user,
  userSanctions,
  schools,
  courses,
  aliases,
  documents as d,
  reports,
  requests,
  takedowns,
} from "@/db/schema";
import { VISIT_DAYS, STATS_WEEKS, type AdminStats } from "@/lib/admin-stats";
import type { AccountLock } from "@/lib/types";
import { voteCount } from "@/modules/interaction/vote-count";
import { Failure } from "@/lib/server/http";

export async function getOverviewCounts() {
  const {
    rows: [row],
  } = await db.execute(sql`
    select
      (select count(*)::int from documents where status = 'pending') as "pendingDocuments",
      (select count(*)::int from documents where status = 'published') as "publishedDocuments",
      (select count(*)::int from reports where status = 'open') as "openReports",
      (select count(*)::int from takedown_requests where status in ('received','hidden','countered')) as "openTakedowns",
      (select count(*)::int from takedown_requests
        where status = 'received'
        and (
          (requester_type = 'authority' and received_at <= now() - interval '18 hours')
          or (track = 'A')
          or (received_at <= now() - interval '48 hours')
        )
      ) as "urgentTakedowns",
      (select count(*)::int from feedback where status = 'new') as "newFeedback",
      (select count(*)::int from users) as "totalUsers"
  `);
  return row;
}

type StatsRow = Omit<AdminStats, "schools" | "storageLimit"> & {
  schools: { school: string; count: number }[];
};

/** Gộp vào một câu để chỉ đi một lượt tới database. Tuần theo giờ Việt Nam. */
export async function getStats(): Promise<StatsRow> {
  const approved = day(sql`coalesce(p.approved_at, p.uploaded_at)`);
  const weekEnd = sql`w.start + interval '1 week'`;
  const {
    rows: [row],
  } = await db.execute(sql`
    with p as materialized (
      select d.id, d.title, d.type, d.course_slug, d.download_count,
        d.approved_at, d.uploaded_at
      from documents d where d.status = 'published'
    ),
    w as (
      select generate_series(
        last - ${STATS_WEEKS - 1} * interval '1 week', last, interval '1 week'
      ) as start
      from (select date_trunc('week', ${day(sql`now()`)}) as last) this_week
    )
    select
      (select count(*)::int from p) as documents,
      (select coalesce(sum(download_count), 0)::int from p) as downloads,
      (select count(*)::int from users where nickname is not null) as members,
      (select count(distinct course_slug)::int from p) as courses,
      (select coalesce(sum(size_bytes), 0)::float8 from documents
        where object_key is not null) as "storageBytes",
      ${list(sql`
        select to_char(w.start, 'YYYY-MM-DD') as start,
          (select count(*)::int from p where ${approved} < ${weekEnd}) as total,
          (select count(*)::int from documents d where d.status <> 'uploading'
            and ${day(sql`d.uploaded_at`)} >= w.start
            and ${day(sql`d.uploaded_at`)} < ${weekEnd}) as submitted,
          (select count(*)::int from users u where u.nickname is not null
            and ${day(sql`u.created_at`)} >= w.start
            and ${day(sql`u.created_at`)} < ${weekEnd}) as members
        from w order by w.start
      `)} as weeks,
      ${list(sql`
        select to_char(day, 'YYYY-MM-DD') as day,
          (count(*) filter (where is_member))::int as members,
          (count(*) filter (where not is_member))::int as guests
        from daily_visitors
        where day > ${day(sql`now()`)}::date - ${VISIT_DAYS}::int
        group by day order by day
      `)} as visits,
      (select to_char(min(day), 'YYYY-MM-DD') from daily_visitors)
        as "visitsSince",
      ${list(sql`
        select status, count(*)::int as count from documents
        where status <> 'uploading' group by status
      `)} as statuses,
      ${list(sql`
        select type, count(*)::int as count from p group by type
      `)} as types,
      ${list(sql`
        select c.school, count(*)::int as count
        from p join ${courses} c on c.slug = p.course_slug group by c.school
      `)} as schools,
      ${list(sql`
        select id, title, download_count as downloads from p
        where download_count > 0
        order by download_count desc, title limit 5
      `)} as top
  `);
  return row as unknown as StatsRow;
}

export function listCourseRequests(
  school: string | undefined,
  limit: number,
  offset: number,
) {
  return (
    db
      .select({
        slug: courses.slug,
        code: courses.code,
        name: courses.name,
        school: courses.school,
        requestCount: sql<number>`count(*)::int`,
        lastRequestedAt: sql<Date>`max(document_requests.created_at)`.mapWith(
          requests.createdAt,
        ),
      })
      .from(courses)
      .innerJoin(
        sql`document_requests`,
        sql`document_requests.course_slug = ${courses.slug}`,
      )
      .where(school ? eq(courses.school, school) : undefined)
      .groupBy(courses.slug, courses.name, courses.school, courses.code)
      // Nhiều trường dùng chung mã môn, nên cần thêm slug để các trang không lặp.
      .orderBy(desc(sql`count(*)`), courses.code, courses.slug)
      .limit(limit)
      .offset(offset)
  );
}

/** Chỉ người đã thiết lập hồ sơ. Không trả email và tên của tài khoản Google. */
export function listUsers(
  q: string,
  school: string | undefined,
  limit: number,
  offset: number,
) {
  const term = "%" + q.replace(/[\\%_]/g, "\\$&") + "%";
  const current = getRankingTermKey(getRankingTerm(new Date().toISOString()));
  const order = [
    sql`case ${user.role} when 'admin' then 0 else 1 end`,
    desc(user.createdAt),
    user.id,
  ] as const;
  const accounts = db.$with("account_page").as(
    db
      .select({ id: user.id })
      .from(user)
      .where(
        and(
          isNotNull(user.nickname),
          school ? eq(user.school, school) : undefined,
          q
            ? sql`vnu_fold(${user.nickname}) like vnu_fold(${term})`
            : undefined,
        ),
      )
      .orderBy(...order)
      .limit(limit)
      .offset(offset),
  );
  const totals = termTotals(
    current,
    sql`documents.uploader_id in (select id from account_page)`,
  );
  return db
    .with(accounts)
    .select({
      id: user.id,
      currentTermPoints: sql<number>`coalesce(totals.points, 0)`,
      nickname: user.nickname,
      avatarUrl: user.avatarUrl,
      school: user.school,
      faculty: user.faculty,
      cohort: user.cohort,
      role: user.role,
      showOnLeaderboard: user.showOnLeaderboard,
      lock: user.lock,
      createdAt: user.createdAt,
    })
    .from(user)
    .innerJoin(accounts, eq(user.id, accounts.id))
    .leftJoin(sql`(${totals}) as totals`, sql`totals.uploader_id = ${user.id}`)
    .orderBy(...order);
}

/**
 * Mọi tài liệu một người đã gửi, mới nhất đứng trước, kèm số liệu. Tệp đang tải
 * lên dở thì không tính. Phải nối bảng `courses`: chỉ đọc một bảng thì Drizzle bỏ
 * tên bảng trước cột, các câu đếm bên trong sẽ so nhầm cột.
 */
export function listUserDocuments(
  userId: string,
  limit: number,
  offset: number,
) {
  return db
    .select({
      id: d.id,
      title: d.title,
      type: d.type,
      status: d.status,
      courseName: courses.name,
      uploadedAt: d.uploadedAt,
      upvotes: voteCount(1),
      downvotes: voteCount(-1),
      downloads: d.downloadCount,
      bookmarks: sql<number>`(select count(*)::int from bookmarks b where b.document_id=${d.id})`,
    })
    .from(d)
    .innerJoin(courses, eq(courses.slug, d.courseSlug))
    .where(and(eq(d.uploaderId, userId), ne(d.status, "uploading")))
    .orderBy(desc(d.uploadedAt), d.id)
    .limit(limit)
    .offset(offset);
}

export function listUserSanctions(userId: string) {
  return db
    .select({
      id: userSanctions.id,
      actorId: userSanctions.actorId,
      level: userSanctions.level,
      reason: userSanctions.reason,
      unlockAt: userSanctions.unlockAt,
      appealNote: userSanctions.appealNote,
      appealStatus: userSanctions.appealStatus,
      createdAt: userSanctions.createdAt,
    })
    .from(userSanctions)
    .where(eq(userSanctions.userId, userId))
    .orderBy(desc(userSanctions.createdAt), desc(userSanctions.id));
}

export function applySanction(
  userId: string,
  actorId: string,
  input: {
    level: "warning" | "temporary" | "permanent" | "lifted";
    reason: string;
    unlockAt?: Date | null;
    appealNote?: string;
    appealStatus?: string;
  },
) {
  return db.transaction(async (tx) => {
    const [target] = await tx
      .select({ id: user.id, role: user.role })
      .from(user)
      .where(eq(user.id, userId))
      .for("update");
    if (!target) throw new Failure(404, "USER");
    // Quản trị viên không xử lý nhau, chỉ được bỏ mức đang có.
    if (target.role === "admin" && input.level !== "lifted")
      throw new Failure(403, "ADMIN_TARGET");
    const nextLock: AccountLock | null =
      input.level === "lifted"
        ? null
        : {
            level: input.level,
            reason: input.reason,
            unlockAt:
              input.level === "temporary" && input.unlockAt
                ? input.unlockAt.toISOString()
                : null,
          };
    await tx.update(user).set({ lock: nextLock }).where(eq(user.id, userId));
    const [sanction] = await tx
      .insert(userSanctions)
      .values({
        userId,
        actorId,
        level: input.level,
        reason: input.reason,
        unlockAt: input.unlockAt ?? null,
        appealNote: input.appealNote ?? null,
        appealStatus: input.appealStatus ?? null,
      })
      .returning({
        id: userSanctions.id,
        level: userSanctions.level,
        unlockAt: userSanctions.unlockAt,
        createdAt: userSanctions.createdAt,
      });
    return { sanction, lock: nextLock };
  });
}

export function createCourse(input: {
  slug: string;
  code: string;
  name: string;
  school: string;
  credits: number;
  semesters: string[];
  aliases: string[];
}) {
  return db.transaction(async (tx) => {
    const [school] = await tx
      .select({ code: schools.code })
      .from(schools)
      .where(eq(schools.code, input.school));
    if (!school) throw new Failure(400, "SCHOOL");
    if (input.school === "VNU") throw new Failure(400, "SCHOOL");
    const [created] = await insertOfferings(tx, [input]);
    if (!created) throw new Failure(409, "COURSE_EXISTS");
    const rows = semesterRows(input.slug, input.semesters);
    if (rows.length) await tx.insert(courseSemesters).values(rows);
    const uniqueAliases = [...new Set(input.aliases)];
    if (uniqueAliases.length) {
      await tx
        .insert(aliases)
        .values(
          uniqueAliases.map((alias) => ({ courseSlug: input.slug, alias })),
        )
        .onConflictDoNothing();
    }
    return {
      ...input,
      semesters: rows.map((r) => r.semester),
      aliases: uniqueAliases,
    };
  });
}

export function updateCourse(
  slug: string,
  input: {
    code?: string;
    name?: string;
    credits?: number;
    semesters?: string[];
    aliases?: string[];
  },
) {
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(courses)
      .where(eq(courses.slug, slug))
      .for("update");
    if (!existing) throw new Failure(404, "COURSE");
    const { aliases: nextAliases, semesters, ...fields } = input;
    if (semesters !== undefined) {
      await tx
        .delete(courseSemesters)
        .where(eq(courseSemesters.courseSlug, slug));
      const rows = semesterRows(slug, semesters);
      if (rows.length) await tx.insert(courseSemesters).values(rows);
    }
    const current = (
      await tx
        .select()
        .from(courseSemesters)
        .where(eq(courseSemesters.courseSlug, slug))
        .orderBy(courseSemesters.position)
    ).map((r) => r.semester);
    let updated = existing;
    if (Object.keys(fields).length) {
      if (
        (fields.name !== undefined && fields.name !== existing.name) ||
        (fields.code !== undefined && fields.code !== existing.code)
      ) {
        if (existing.scope !== "SCHOOL_SPECIFIC")
          throw new Failure(409, "SHARED_COURSE");
        if (fields.code !== undefined && fields.code !== existing.code) {
          const [taken] = await tx
            .select({ slug: courses.slug })
            .from(courses)
            .where(
              and(
                eq(courses.school, existing.school),
                eq(courses.code, fields.code),
              ),
            );
          if (taken) throw new Failure(409, "COURSE_EXISTS");
        }
        await tx
          .update(courseDefinitions)
          .set({ name: fields.name, code: fields.code })
          .where(
            and(
              eq(courseDefinitions.code, existing.code),
              eq(courseDefinitions.namespace, "local:" + existing.school),
            ),
          );
      }
      if (fields.credits !== undefined)
        await tx
          .update(schoolCourses)
          .set({ credits: fields.credits })
          .where(eq(schoolCourses.slug, slug));
      [updated] = await tx.select().from(courses).where(eq(courses.slug, slug));
    }
    if (nextAliases !== undefined) {
      await tx.delete(aliases).where(eq(aliases.courseSlug, slug));
      const uniqueAliases = [...new Set(nextAliases)];
      if (uniqueAliases.length) {
        await tx
          .insert(aliases)
          .values(uniqueAliases.map((alias) => ({ courseSlug: slug, alias })))
          .onConflictDoNothing();
      }
      return { ...updated, semesters: current, aliases: uniqueAliases };
    }
    return { ...updated, semesters: current };
  });
}

export { d, reports, takedowns };
