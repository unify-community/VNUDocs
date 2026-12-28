import { and, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { documents as d, takedowns } from "@/db/schema";
import type { CounterNotice, TakedownParty } from "@/lib/types";
import { Failure } from "@/lib/server/http";
import { getCounterDeadline } from "@/lib/takedown";
import { assertActionAllowed, assertCounterOpen } from "./takedown.rules";

export function createTakedown(input: {
  documentId: string;
  track: "A" | "B";
  requesterType: "authority" | "rights_holder" | "other";
  requester: TakedownParty;
  reason: string;
  evidence: string[];
}) {
  return db.transaction(async (tx) => {
    const [doc] = await tx
      .select({ id: d.id })
      .from(d)
      .where(and(eq(d.id, input.documentId), ne(d.status, "removed")))
      .for("share");
    if (!doc) throw new Failure(404, "DOCUMENT");
    const [created] = await tx.insert(takedowns).values(input).returning({
      id: takedowns.id,
      track: takedowns.track,
      status: takedowns.status,
      receivedAt: takedowns.receivedAt,
    });
    return created;
  });
}

export function listTakedowns(
  filters: { status?: string; track?: string },
  limit: number,
  offset: number,
) {
  return db
    .select({
      id: takedowns.id,
      documentId: takedowns.documentId,
      documentTitle: d.title,
      documentStatus: d.status,
      track: takedowns.track,
      requesterType: takedowns.requesterType,
      requester: takedowns.requester,
      reason: takedowns.reason,
      evidence: takedowns.evidence,
      status: takedowns.status,
      receivedAt: takedowns.receivedAt,
      hiddenAt: takedowns.hiddenAt,
      counterDeadlineAt: takedowns.counterDeadlineAt,
      counterNotice: takedowns.counterNotice,
      handlerId: takedowns.handlerId,
      notifiedAt: takedowns.notifiedAt,
      restoredAt: takedowns.restoredAt,
      resolutionNote: takedowns.resolutionNote,
      resolvedAt: takedowns.resolvedAt,
    })
    .from(takedowns)
    .innerJoin(d, eq(takedowns.documentId, d.id))
    .where(
      and(
        filters.status ? eq(takedowns.status, filters.status) : undefined,
        filters.track ? eq(takedowns.track, filters.track) : undefined,
      ),
    )
    .orderBy(desc(takedowns.receivedAt), takedowns.id)
    .limit(limit)
    .offset(offset);
}

export function applyTakedownAction(
  id: string,
  handlerId: string,
  action: "hide" | "restore" | "remove" | "dismiss",
  resolutionNote?: string,
  notified?: boolean,
) {
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(takedowns)
      .where(eq(takedowns.id, id))
      .for("update");
    if (!existing) throw new Failure(404, "TAKEDOWN");
    const now = new Date();
    assertActionAllowed(existing, action, resolutionNote, now);
    if (action === "hide") {
      const counterDeadlineAt =
        existing.track === "B"
          ? new Date(getCounterDeadline(now.toISOString()))
          : null;
      await tx
        .update(d)
        .set({
          status: "hidden",
          hiddenAt: now,
          hiddenReason: resolutionNote ?? existing.reason,
        })
        .where(eq(d.id, existing.documentId));
      const [updated] = await tx
        .update(takedowns)
        .set({
          status: "hidden",
          hiddenAt: now,
          handlerId,
          counterDeadlineAt,
          ...(notified ? { notifiedAt: now } : {}),
          ...(resolutionNote ? { resolutionNote } : {}),
        })
        .where(eq(takedowns.id, id))
        .returning({
          id: takedowns.id,
          status: takedowns.status,
          hiddenAt: takedowns.hiddenAt,
          counterDeadlineAt: takedowns.counterDeadlineAt,
        });
      return updated;
    }
    if (action === "restore") {
      // Hai hồ sơ của một bài đóng cùng lúc phải thấy kết quả của nhau.
      await tx
        .select({ id: d.id })
        .from(d)
        .where(eq(d.id, existing.documentId))
        .for("update");
      await tx
        .update(d)
        .set({
          status: "published",
          hiddenAt: null,
          hiddenReason: null,
        })
        .where(
          and(
            eq(d.id, existing.documentId),
            eq(d.status, "hidden"),
            sql`${d.approvedAt} is not null`,
            sql`not exists(select 1 from takedown_requests t where t.document_id=${d.id} and t.id<>${id} and t.status in ('received','hidden','countered'))`,
          ),
        );
      const [updated] = await tx
        .update(takedowns)
        .set({
          status: "restored",
          restoredAt: now,
          resolvedAt: now,
          handlerId,
          ...(resolutionNote ? { resolutionNote } : {}),
        })
        .where(eq(takedowns.id, id))
        .returning({
          id: takedowns.id,
          status: takedowns.status,
          restoredAt: takedowns.restoredAt,
          resolvedAt: takedowns.resolvedAt,
        });
      return updated;
    }
    if (action === "remove") {
      await tx
        .update(d)
        .set({ status: "removed", removedAt: now, removedBy: handlerId })
        .where(eq(d.id, existing.documentId));
      const [updated] = await tx
        .update(takedowns)
        .set({
          status: "removed",
          resolvedAt: now,
          handlerId,
          ...(resolutionNote ? { resolutionNote } : {}),
        })
        .where(eq(takedowns.id, id))
        .returning({
          id: takedowns.id,
          status: takedowns.status,
          resolvedAt: takedowns.resolvedAt,
        });
      return updated;
    }
    const [updated] = await tx
      .update(takedowns)
      .set({
        status: "dismissed",
        resolvedAt: now,
        handlerId,
        ...(resolutionNote ? { resolutionNote } : {}),
      })
      .where(eq(takedowns.id, id))
      .returning({
        id: takedowns.id,
        status: takedowns.status,
        resolvedAt: takedowns.resolvedAt,
      });
    return updated;
  });
}

export function listDisputesForUser(
  ownerId: string,
  limit: number,
  offset: number,
) {
  return db
    .select({
      id: takedowns.id,
      documentId: takedowns.documentId,
      documentTitle: d.title,
      track: takedowns.track,
      requesterType: takedowns.requesterType,
      status: takedowns.status,
      reason: takedowns.reason,
      receivedAt: takedowns.receivedAt,
      hiddenAt: takedowns.hiddenAt,
      counterDeadlineAt: takedowns.counterDeadlineAt,
      resolvedAt: takedowns.resolvedAt,
    })
    .from(takedowns)
    .innerJoin(d, eq(takedowns.documentId, d.id))
    .where(eq(d.uploaderId, ownerId))
    .orderBy(desc(takedowns.receivedAt), takedowns.id)
    .limit(limit)
    .offset(offset);
}

export async function findDisputeForUser(id: string, ownerId: string) {
  const [row] = await db
    .select({
      id: takedowns.id,
      documentId: takedowns.documentId,
      documentTitle: d.title,
      track: takedowns.track,
      requesterType: takedowns.requesterType,
      status: takedowns.status,
      reason: takedowns.reason,
      evidence: takedowns.evidence,
      receivedAt: takedowns.receivedAt,
      hiddenAt: takedowns.hiddenAt,
      counterDeadlineAt: takedowns.counterDeadlineAt,
      counterNotice: takedowns.counterNotice,
      resolutionNote: takedowns.resolutionNote,
      resolvedAt: takedowns.resolvedAt,
    })
    .from(takedowns)
    .innerJoin(d, eq(takedowns.documentId, d.id))
    .where(and(eq(takedowns.id, id), eq(d.uploaderId, ownerId)));
  return row ?? null;
}

export async function submitCounterNotice(
  id: string,
  ownerId: string,
  notice: CounterNotice,
) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({ takedown: takedowns })
      .from(takedowns)
      .innerJoin(d, eq(takedowns.documentId, d.id))
      .where(and(eq(takedowns.id, id), eq(d.uploaderId, ownerId)))
      .for("update");
    if (!row) throw new Failure(404, "DISPUTE");
    assertCounterOpen(row.takedown, new Date());
    const [updated] = await tx
      .update(takedowns)
      .set({ status: "countered", counterNotice: notice })
      .where(and(eq(takedowns.id, id), inArray(takedowns.status, ["hidden"])))
      .returning({
        id: takedowns.id,
        status: takedowns.status,
        counterNotice: takedowns.counterNotice,
      });
    return updated;
  });
}
