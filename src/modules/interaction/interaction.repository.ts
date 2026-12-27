import { and, eq, ne, desc, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  documents as d,
  votes,
  bookmarks,
  requests,
  courses,
  user,
} from "@/db/schema";
import { Failure } from "@/lib/server/http";

export const effectiveVote = sql`${user.lock}->>'level' is distinct from 'permanent' and ${votes.userId} is distinct from ${d.uploaderId}`;

export function voteCount(value: 1 | -1) {
  return sql<number>`(select count(*)::int from votes join users on users.id=votes.user_id where votes.document_id=${d.id} and votes.value=${value} and ${effectiveVote})`;
}
export type Change =
  { kind: "vote"; value: 1 | -1 | null } | { kind: "bookmark"; value: boolean };
export function changeDocument(
  userId: string,
  documentId: string,
  change: Change,
) {
  return db.transaction(async (tx) => {
    const [doc] = await tx
      .select({ owner: d.uploaderId })
      .from(d)
      .where(and(eq(d.id, documentId), eq(d.status, "published")))
      .for("share");
    if (!doc) throw new Failure(404, "DOCUMENT");
    const key = { userId, documentId };
    if (change.kind === "bookmark") {
      if (change.value)
        await tx.insert(bookmarks).values(key).onConflictDoNothing();
      else
        await tx
          .delete(bookmarks)
          .where(
            and(
              eq(bookmarks.userId, userId),
              eq(bookmarks.documentId, documentId),
            ),
          );
      return;
    }
    if (doc.owner === userId) throw new Failure(403, "SELF_VOTE");
    if (change.value === null) {
      await tx
        .delete(votes)
        .where(and(eq(votes.userId, userId), eq(votes.documentId, documentId)));
      return;
    }
    const value = change.value;
    await tx
      .insert(votes)
      .values({ ...key, value })
      .onConflictDoUpdate({
        target: [votes.userId, votes.documentId],
        set: { value, votedAt: sql`now()` },
        setWhere: ne(votes.value, value),
      });
  });
}
export function changeRequest(
  userId: string,
  courseSlug: string,
  add: boolean,
) {
  return db.transaction(async (tx) => {
    const [course] = await tx
      .select({ slug: courses.slug })
      .from(courses)
      .where(eq(courses.slug, courseSlug))
      .for("key share");
    if (!course) throw new Failure(404, "COURSE");
    if (add)
      await tx
        .insert(requests)
        .values({ userId, courseSlug })
        .onConflictDoNothing();
    else
      await tx
        .delete(requests)
        .where(
          and(eq(requests.userId, userId), eq(requests.courseSlug, courseSlug)),
        );
  });
}
export function saved(userId: string, limit: number, offset: number) {
  return db
    .select({
      id: d.id,
      title: d.title,
      courseSlug: d.courseSlug,
      type: d.type,
      format: d.format,
      savedAt: bookmarks.createdAt,
    })
    .from(bookmarks)
    .innerJoin(d, eq(bookmarks.documentId, d.id))
    .where(and(eq(bookmarks.userId, userId), eq(d.status, "published")))
    .orderBy(desc(bookmarks.createdAt), d.id)
    .limit(limit)
    .offset(offset);
}
export function myRequests(userId: string, limit: number, offset: number) {
  return db
    .select({ courseSlug: requests.courseSlug, createdAt: requests.createdAt })
    .from(requests)
    .where(eq(requests.userId, userId))
    .orderBy(desc(requests.createdAt), requests.courseSlug)
    .limit(limit)
    .offset(offset);
}
export function myInteraction(userId: string, id: string) {
  return db
    .select({
      vote: votes.value,
      bookmarked: sql<boolean>`${bookmarks.userId} is not null`,
    })
    .from(d)
    .leftJoin(votes, and(eq(votes.documentId, d.id), eq(votes.userId, userId)))
    .leftJoin(
      bookmarks,
      and(eq(bookmarks.documentId, d.id), eq(bookmarks.userId, userId)),
    )
    .where(and(eq(d.id, id), eq(d.status, "published")));
}
