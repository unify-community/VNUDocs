import { and, eq, ne, sql, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { documents as d } from "@/db/schema";

import type { Review } from "./moderation.types";
const clear = sql`not exists(select 1 from takedown_requests t where t.document_id=${d.id} and t.status in ('received','hidden','countered'))`;

export async function restoreHidden(id: string) {
  const [doc] = await db
    .update(d)
    .set({
      status: "published",
      hiddenAt: null,
      hiddenReason: null,
    })
    .where(
      and(eq(d.id, id), eq(d.status, "hidden"), isNotNull(d.approvedAt), clear),
    )
    .returning({ id: d.id, status: d.status });
  return doc;
}
export async function decide(id: string, reviewerId: string, input: Review) {
  if (input.status === "hidden") {
    const [hidden] = await db
      .update(d)
      .set({
        status: "hidden",
        hiddenAt: new Date(),
        hiddenReason: input.reason,
      })
      .where(and(eq(d.id, id), eq(d.status, "published"), clear))
      .returning({ id: d.id, status: d.status });
    return hidden;
  }
  const [doc] = await db
    .update(d)
    .set({
      status: input.status,
      reviewerId,
      ...(input.status === "published"
        ? { approvedAt: new Date() }
        : { rejectedAt: new Date(), rejectionReason: input.reason }),
    })
    .where(and(eq(d.id, id), eq(d.status, "pending"), clear))
    .returning({ id: d.id, status: d.status });

  return doc;
}
export async function markRemoved(
  id: string,
  ownerId: string | null,
  actorId: string,
) {
  const [doc] = await db
    .update(d)
    .set({ status: "removed", removedAt: new Date(), removedBy: actorId })
    .where(
      and(
        eq(d.id, id),
        ownerId === null ? undefined : eq(d.uploaderId, ownerId),
        ne(d.status, "removed"),
        ne(d.status, "uploading"),
        clear,
      ),
    )
    .returning({ id: d.id });

  return doc;
}
