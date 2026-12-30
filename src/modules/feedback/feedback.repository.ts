import { and, desc, eq, gt, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { feedback as f, user } from "@/db/schema";
import type { FeedbackKind, FeedbackStatus } from "@/lib/feedback";

export async function getFeedbackBytes() {
  const [{ total }] = await db
    .select({ total: sql<string>`coalesce(sum(${f.imageBytes}),0)` })
    .from(f);
  return Number(total);
}

export async function countRecentFeedback(userId: string) {
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(f)
    .where(
      and(
        eq(f.userId, userId),
        gt(f.createdAt, sql`now() - interval '24 hours'`),
      ),
    );
  return count;
}

export async function insertFeedback(values: typeof f.$inferInsert) {
  const [row] = await db.insert(f).values(values).returning({ id: f.id });
  return row;
}

const handler = alias(user, "handler");
/** Chưa đọc đứng trước, rồi tới mới nhất. */
export const listFeedback = (
  filter: { id?: string; status?: FeedbackStatus; kind?: FeedbackKind },
  limit: number,
  offset: number,
) =>
  db
    .select({
      id: f.id,
      kind: f.kind,
      message: f.message,
      page: f.page,
      images: f.images,
      status: f.status,
      note: f.note,
      createdAt: f.createdAt,
      handledAt: f.handledAt,
      handlerNickname: handler.nickname,
      senderId: user.id,
      senderNickname: user.nickname,
      senderSchool: user.school,
    })
    .from(f)
    .innerJoin(user, eq(user.id, f.userId))
    .leftJoin(handler, eq(handler.id, f.handlerId))
    .where(
      and(
        filter.id ? eq(f.id, filter.id) : undefined,
        filter.status ? eq(f.status, filter.status) : undefined,
        filter.kind ? eq(f.kind, filter.kind) : undefined,
      ),
    )
    .orderBy(
      sql`case ${f.status} when 'new' then 0 when 'read' then 1 else 2 end`,
      desc(f.createdAt),
      desc(f.id),
    )
    .limit(limit)
    .offset(offset);

export async function findFeedbackImages(id: string) {
  const [row] = await db
    .select({ images: f.images })
    .from(f)
    .where(eq(f.id, id));
  return row?.images;
}

export async function updateFeedback(
  id: string,
  handlerId: string,
  { status, note }: { status: FeedbackStatus; note: string },
) {
  const [row] = await db
    .update(f)
    .set({
      status,
      note: note || null,
      handlerId: status === "new" ? null : handlerId,
      handledAt: status === "new" ? null : sql`now()`,
    })
    .where(eq(f.id, id))
    .returning({ id: f.id });
  return row;
}

export async function deleteFeedback(id: string) {
  const [row] = await db
    .delete(f)
    .where(eq(f.id, id))
    .returning({ images: f.images });
  return row;
}
