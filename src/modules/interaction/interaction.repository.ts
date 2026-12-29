import { and, eq, ne, desc, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  documents as d,
  votes,
  bookmarks,
  requests,
  courses,
} from "@/db/schema";
import {
  documentViewColumns,
  uploader,
} from "@/modules/document/document.view";
import { Failure } from "@/lib/server/http";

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
      return tx
        .insert(requests)
        .values({ userId, courseSlug })
        .onConflictDoUpdate({
          target: [requests.userId, requests.courseSlug],
          set: { createdAt: sql`now()` },
          setWhere: sql`${requests.createdAt} < now() - interval '30 days'`,
        })
        .returning({ slug: requests.courseSlug });
    return tx
      .delete(requests)
      .where(
        and(eq(requests.userId, userId), eq(requests.courseSlug, courseSlug)),
      )
      .returning({ slug: requests.courseSlug });
  });
}
export function saved(userId: string, limit: number, offset: number) {
  return db
    .select({ ...documentViewColumns, savedAt: bookmarks.createdAt })
    .from(bookmarks)
    .innerJoin(d, eq(bookmarks.documentId, d.id))
    .innerJoin(courses, eq(courses.slug, d.courseSlug))
    .leftJoin(uploader, eq(uploader.id, d.uploaderId))
    .where(and(eq(bookmarks.userId, userId), eq(d.status, "published")))
    .orderBy(desc(bookmarks.createdAt), d.id)
    .limit(limit)
    .offset(offset);
}
export function myRequests(userId: string, limit: number, offset: number) {
  return db
    .select({ courseSlug: requests.courseSlug, createdAt: requests.createdAt })
    .from(requests)
    .where(
      and(
        eq(requests.userId, userId),
        sql`${requests.createdAt} >= now() - interval '30 days'`,
      ),
    )
    .orderBy(desc(requests.createdAt), requests.courseSlug)
    .limit(limit)
    .offset(offset);
}
export function myInteraction(userId: string, id: string) {
  return db
    .select({
      vote: votes.value,
      isOwn: sql<boolean>`${d.uploaderId} is not distinct from ${userId}`,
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
