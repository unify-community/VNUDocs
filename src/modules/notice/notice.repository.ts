import { and, desc, eq, gt, isNull, lt, lte, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  announcements,
  documents as d,
  noticeReads,
  rankNotices,
  user,
  userSanctions,
  votes,
  type StoredMedia,
} from "@/db/schema";
import { diffTopRanks, TOP_RANKS } from "@/lib/notices";
import { getRankingTerm, getRankingTermKey } from "@/lib/scoring";
import { rankEntries } from "@/modules/interaction/leaderboard";
import { effectiveVote } from "@/modules/interaction/vote-count";

const a = announcements;
const LIST_LIMIT = 30;
const ADMIN_LIMIT = 100;
/** Mỗi loại thông báo tài khoản chỉ lấy chừng này dòng mới nhất. */
const KIND_LIMIT = 30;

const isLive = and(
  lte(a.publishedAt, sql`now()`),
  or(isNull(a.expiresAt), gt(a.expiresAt, sql`now()`)),
);
const columns = {
  id: a.id,
  title: a.title,
  body: a.body,
  category: a.category,
  media: a.media,
  linkLabel: a.linkLabel,
  linkUrl: a.linkUrl,
  isPinned: a.isPinned,
  publishedAt: a.publishedAt,
};

export const listLiveAnnouncements = () =>
  db
    .select(columns)
    .from(a)
    .where(isLive)
    .orderBy(desc(a.isPinned), desc(a.publishedAt), desc(a.id))
    .limit(LIST_LIMIT);

const adminColumns = {
  ...columns,
  expiresAt: a.expiresAt,
  updatedAt: a.updatedAt,
};
export const listAllAnnouncements = () =>
  db
    .select(adminColumns)
    .from(a)
    .orderBy(
      sql`${a.publishedAt} is not null`,
      desc(a.isPinned),
      desc(a.publishedAt),
      desc(a.createdAt),
    )
    .limit(ADMIN_LIMIT);

export async function findAnnouncementMedia(id: string) {
  const [row] = await db
    .select({ media: a.media, isLive: sql<boolean>`${isLive}` })
    .from(a)
    .where(eq(a.id, id));
  return row;
}

export async function getAnnouncementMediaBytes() {
  const [{ total }] = await db
    .select({ total: sql<string>`coalesce(sum(${a.mediaBytes}),0)` })
    .from(a);
  return Number(total);
}

type AnnouncementValues = typeof a.$inferInsert;
export async function insertAnnouncement(values: AnnouncementValues) {
  const [row] = await db.insert(a).values(values).returning(adminColumns);
  return row;
}
/**
 * `toMedia` nhận các tệp đang có lúc đã khóa dòng, để hai người sửa cùng lúc
 * không giữ lại tệp vừa bị xóa. Trả về cả tệp cũ để dọn sau khi ghi xong.
 */
export function updateAnnouncement(
  id: string,
  values: Partial<AnnouncementValues>,
  toMedia: (
    current: StoredMedia[],
  ) => Pick<AnnouncementValues, "media" | "mediaBytes">,
) {
  return db.transaction(async (tx) => {
    const [previous] = await tx
      .select({ media: a.media })
      .from(a)
      .where(eq(a.id, id))
      .for("update");
    if (!previous) return null;
    const [row] = await tx
      .update(a)
      .set({ ...values, ...toMedia(previous.media) })
      .where(eq(a.id, id))
      .returning(adminColumns);
    return { row, previousMedia: previous.media };
  });
}
export async function deleteAnnouncement(id: string) {
  const [row] = await db
    .delete(a)
    .where(eq(a.id, id))
    .returning({ media: a.media });
  return row;
}

/** Mọi dòng của một tài khoản, chưa gộp thành danh sách. */
export async function readAccountNotices(userId: string) {
  const mine = eq(d.uploaderId, userId);
  const latestVote = sql<Date>`max(${votes.votedAt})`.mapWith(votes.votedAt);
  const [upvotes, documents, ranks, sanctions, reads] = await Promise.all([
    db
      .select({
        documentId: d.id,
        title: d.title,
        count: sql<number>`count(*)::int`,
        at: latestVote,
      })
      .from(votes)
      .innerJoin(d, eq(d.id, votes.documentId))
      .innerJoin(user, eq(user.id, votes.userId))
      .where(
        and(mine, eq(d.status, "published"), eq(votes.value, 1), effectiveVote),
      )
      .groupBy(d.id, d.title)
      .orderBy(desc(latestVote))
      .limit(KIND_LIMIT),
    db
      .select({
        documentId: d.id,
        title: d.title,
        status: d.status,
        approvedAt: d.approvedAt,
        rejectedAt: d.rejectedAt,
        rejectionReason: d.rejectionReason,
        hiddenAt: d.hiddenAt,
        hiddenReason: d.hiddenReason,
        removedAt: d.removedAt,
      })
      .from(d)
      .where(
        and(
          mine,
          or(
            eq(d.status, "published"),
            eq(d.status, "rejected"),
            eq(d.status, "hidden"),
            // Tự xóa bài của mình thì không cần báo.
            and(
              eq(d.status, "removed"),
              sql`${d.removedBy} is not null and ${d.removedBy} <> ${userId}`,
            ),
          ),
        ),
      )
      .orderBy(
        sql`greatest(${d.approvedAt},${d.rejectedAt},${d.hiddenAt},${d.removedAt}) desc nulls last`,
      )
      .limit(KIND_LIMIT),
    db
      .selectDistinctOn([rankNotices.term], {
        id: rankNotices.id,
        term: rankNotices.term,
        kind: rankNotices.kind,
        rank: rankNotices.rank,
        createdAt: rankNotices.createdAt,
      })
      .from(rankNotices)
      .where(eq(rankNotices.userId, userId))
      .orderBy(rankNotices.term, desc(rankNotices.createdAt)),
    db
      .select({
        id: userSanctions.id,
        level: userSanctions.level,
        reason: userSanctions.reason,
        unlockAt: userSanctions.unlockAt,
        createdAt: userSanctions.createdAt,
      })
      .from(userSanctions)
      .where(eq(userSanctions.userId, userId))
      .orderBy(desc(userSanctions.createdAt))
      .limit(KIND_LIMIT),
    db
      .select({ seenAt: noticeReads.seenAt })
      .from(noticeReads)
      .where(eq(noticeReads.userId, userId)),
  ]);
  return {
    upvotes,
    documents,
    ranks,
    sanctions,
    seenAt: reads[0]?.seenAt ?? null,
  };
}
export type AccountNoticeRows = Awaited<ReturnType<typeof readAccountNotices>>;

/** Mốc đã xem chỉ đi tới, và không vượt quá giờ của máy chủ. */
export async function markNoticesSeen(userId: string, seenAt: Date) {
  const next = sql`least(${seenAt.toISOString()}::timestamptz, now())`;
  await db
    .insert(noticeReads)
    .values({ userId, seenAt: next })
    .onConflictDoUpdate({
      target: noticeReads.userId,
      set: { seenAt: sql`greatest(${noticeReads.seenAt}, ${next})` },
    });
}

/**
 * So nhóm đầu bảng với lần chạy trước rồi ghi ai vừa lên, ai vừa rời. Chạy mỗi
 * ngày một lần, nên điểm lên xuống trong ngày không tạo ra hàng loạt thông báo.
 */
export async function syncTopRanks(now = new Date()) {
  const term = getRankingTermKey(getRankingTerm(now.toISOString()));
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(76204124)`);
    const top = await rankEntries(term, TOP_RANKS, 0, tx);
    const latest = await tx
      .selectDistinctOn([rankNotices.userId], {
        userId: rankNotices.userId,
        kind: rankNotices.kind,
      })
      .from(rankNotices)
      .where(eq(rankNotices.term, term))
      .orderBy(rankNotices.userId, desc(rankNotices.createdAt));
    const { entered, left } = diffTopRanks(
      latest.filter(({ kind }) => kind === "entered").map((row) => row.userId),
      top,
    );
    const rows: (typeof rankNotices.$inferInsert)[] = entered.map(
      ({ userId, rank }) => ({
        userId,
        term,
        kind: "entered",
        rank,
        createdAt: now,
      }),
    );
    for (const userId of left) {
      const [owner] = await tx
        .select({ isShown: user.showOnLeaderboard, lock: user.lock })
        .from(user)
        .where(eq(user.id, userId));
      // Tự ẩn tên hoặc đang bị khóa thì không phải là rớt hạng.
      const isOut =
        !owner?.isShown ||
        (owner.lock !== null && owner.lock.level !== "warning");
      rows.push({
        userId,
        term,
        kind: isOut ? "withdrawn" : "dropped",
        rank: null,
        createdAt: now,
      });
    }
    if (rows.length > 0) await tx.insert(rankNotices).values(rows);
    await tx
      .delete(rankNotices)
      .where(lt(rankNotices.createdAt, sql`now()-interval '400 days'`));
    return { rankEntered: entered.length, rankLeft: left.length };
  });
}
