import { and, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { documents as d, takedowns } from "@/db/schema";
import type { CounterNotice, TakedownParty } from "@/lib/types";
import { Failure } from "@/lib/server/http";

export function addBusinessDays(start: Date, days: number) {
  const result = new Date(start.getTime());
  let remaining = days;
  while (remaining > 0) {
    result.setUTCDate(result.getUTCDate() + 1);
    const dow = result.getUTCDay();
    if (dow !== 0 && dow !== 6) remaining -= 1;
  }
  return result;
}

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
    const [created] = await tx
      .insert(takedowns)
      .values(input)
      .returning({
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
    if (action === "hide") {
      if (existing.status !== "received")
        throw new Failure(409, "TAKEDOWN_CONFLICT");
      const counterDeadlineAt =
        existing.track === "B" ? addBusinessDays(now, 10) : null;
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
      if (!["hidden", "countered"].includes(existing.status))
        throw new Failure(409, "TAKEDOWN_CONFLICT");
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
            sql`${d.approvedAt} is not null`,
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
      if (!["received", "hidden", "countered"].includes(existing.status))
        throw new Failure(409, "TAKEDOWN_CONFLICT");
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
    if (existing.status !== "received")
      throw new Failure(409, "TAKEDOWN_CONFLICT");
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
      .select({
        id: takedowns.id,
        track: takedowns.track,
        status: takedowns.status,
        deadline: takedowns.counterDeadlineAt,
        uploaderId: d.uploaderId,
      })
      .from(takedowns)
      .innerJoin(d, eq(takedowns.documentId, d.id))
      .where(and(eq(takedowns.id, id), eq(d.uploaderId, ownerId)))
      .for("update");
    if (!row) throw new Failure(404, "DISPUTE");
    if (
      row.track !== "B" ||
      row.status !== "hidden" ||
      !row.deadline ||
      row.deadline.getTime() < Date.now()
    )
      throw new Failure(409, "COUNTER_CLOSED");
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
