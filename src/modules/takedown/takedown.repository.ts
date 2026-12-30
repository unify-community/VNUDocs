import { evidenceOfCase } from "@/db/projections";
import {
  and,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  ne,
  or,
  sql,
} from "drizzle-orm";
import { db } from "@/db";
import {
  takedownEvidence,
  courses,
  documents as d,
  takedowns,
} from "@/db/schema";
import { isOfficialDocument, uploader } from "@/modules/document/document.view";
import type { CounterNotice, TakedownParty } from "@/lib/types";
import { Failure } from "@/lib/server/http";
import { getCounterDeadline, ORPHAN_REASON } from "@/lib/takedown";
import { assertActionAllowed, assertCounterOpen } from "./takedown.rules";

const receipt = {
  id: takedowns.id,
  track: takedowns.track,
  status: takedowns.status,
  receivedAt: takedowns.receivedAt,
};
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
      .where(
        and(
          eq(d.id, input.documentId),
          // Bài chưa duyệt không công khai nên không ai ngoài người đăng biết.
          inArray(d.status, ["published", "hidden"]),
        ),
      )
      .for("update");
    if (!doc) throw new Failure(404, "DOCUMENT");
    const { evidence, ...record } = input;
    // Gửi lại y hệt thì trả về hồ sơ đang chờ, không mở thêm hồ sơ trùng.
    const waiting = await tx
      .select({ ...receipt, evidence: evidenceOfCase })
      .from(takedowns)
      .where(
        and(
          eq(takedowns.documentId, record.documentId),
          eq(takedowns.status, "received"),
          eq(takedowns.track, record.track),
          eq(takedowns.requesterType, record.requesterType),
          eq(takedowns.requester, record.requester),
          eq(takedowns.reason, record.reason),
        ),
      );
    const same = waiting.find(
      (row) => JSON.stringify(row.evidence) === JSON.stringify(evidence),
    );
    if (same) {
      const { id, track, status, receivedAt } = same;
      return { id, track, status, receivedAt };
    }
    const [created] = await tx
      .insert(takedowns)
      .values(record)
      .returning(receipt);
    if (evidence.length)
      await tx.insert(takedownEvidence).values(
        evidence.map((item, index) => ({
          takedownId: created.id,
          position: index + 1,
          evidence: item,
        })),
      );
    return created;
  });
}

/** Hạn của việc đang chờ, cùng cách tính với `getCurrentDeadline`. */
const caseDeadline = sql`case
  when ${takedowns.resolvedAt} is not null then null
  when ${takedowns.status} = 'countered' then (${takedowns.counterNotice}->>'submittedAt')::timestamptz + interval '72 hours'
  when ${takedowns.requesterType} = 'authority' then ${takedowns.receivedAt} + interval '24 hours'
  when ${takedowns.status} = 'hidden' then coalesce(${takedowns.counterDeadlineAt}, ${takedowns.hiddenAt})
  when ${takedowns.track} = 'B' then ${takedowns.receivedAt} + interval '72 hours'
  else ${takedowns.receivedAt}
end`;

/** Hồ sơ đang mở, gấp hơn đứng trước. Không có thông tin cá nhân của hai bên. */
export function listOpenCases(limit: number) {
  return db
    .select({
      id: takedowns.id,
      documentId: takedowns.documentId,
      title: d.title,
      track: takedowns.track,
      requesterType: takedowns.requesterType,
      status: takedowns.status,
      receivedAt: takedowns.receivedAt,
      hiddenAt: takedowns.hiddenAt,
      counterDeadlineAt: takedowns.counterDeadlineAt,
      counteredAt: sql<
        string | null
      >`${takedowns.counterNotice}->>'submittedAt'`,
      resolvedAt: takedowns.resolvedAt,
    })
    .from(takedowns)
    .innerJoin(d, eq(takedowns.documentId, d.id))
    .where(isNull(takedowns.resolvedAt))
    .orderBy(caseDeadline, takedowns.id)
    .limit(limit);
}

export function listTakedowns(
  filters: { id?: string; status?: string; track?: string },
  limit: number,
  offset: number,
) {
  return (
    db
      .select({
        id: takedowns.id,
        documentId: takedowns.documentId,
        documentTitle: d.title,
        documentStatus: d.status,
        courseCode: courses.code,
        courseName: courses.name,
        // Email chỉ để soạn thư báo cho người đăng.
        uploader: {
          id: uploader.id,
          nickname: uploader.nickname,
          school: uploader.school,
          role: uploader.role,
          lock: uploader.lock,
          email: uploader.email,
        },
        isOfficial: isOfficialDocument,
        track: takedowns.track,
        requesterType: takedowns.requesterType,
        requester: takedowns.requester,
        reason: takedowns.reason,
        evidence: evidenceOfCase,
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
      .innerJoin(courses, eq(courses.slug, d.courseSlug))
      .leftJoin(uploader, eq(uploader.id, d.uploaderId))
      .where(
        and(
          filters.id ? eq(takedowns.id, filters.id) : undefined,
          filters.status ? eq(takedowns.status, filters.status) : undefined,
          filters.track ? eq(takedowns.track, filters.track) : undefined,
        ),
      )
      // Hồ sơ đã đóng không có hạn nên đứng cuối, mới nhận trước.
      .orderBy(
        sql`${caseDeadline} asc nulls last`,
        desc(takedowns.receivedAt),
        takedowns.id,
      )
      .limit(limit)
      .offset(offset)
  );
}

/** Bài đang ẩn vì một hồ sơ đã được khôi phục, không phải do ẩn riêng. */
const hiddenByRestoredCase = sql`exists(select 1 from takedown_requests t where t.document_id=${d.id} and t.status='restored' and t.hidden_at=${d.hiddenAt})`;

/**
 * Đăng lại bài còn ẩn dù mọi hồ sơ đã đóng và bên yêu cầu bị bác. Bài của tài
 * khoản đã xóa thì để nguyên, vì không biết người đó có chọn xóa hẳn không.
 */
export async function releaseSettledDocuments() {
  const released = await db
    .update(d)
    .set({ status: "published", hiddenAt: null, hiddenReason: null })
    .where(
      and(
        eq(d.status, "hidden"),
        isNotNull(d.uploaderId),
        isNull(d.removedAt),
        isNotNull(d.approvedAt),
        hiddenByRestoredCase,
        sql`not exists(select 1 from takedown_requests t where t.document_id=${d.id} and t.status in ('received','hidden','countered'))`,
      ),
    )
    .returning({ id: d.id });
  return { released: released.length };
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
/**
 * Đóng xong hồ sơ cuối cùng thì bài mới lên lại, dù hồ sơ đó được khôi phục hay
 * bị bác. Bài do quản trị viên ẩn riêng vẫn ẩn. Người đăng đã xóa tài khoản và
 * chọn xóa hẳn thì bài chuyển sang đã gỡ.
 */
async function settleDocument(
  tx: Tx,
  { id, documentId }: { id: string; documentId: string },
  action: "restore" | "dismiss",
) {
  // Hai hồ sơ của một bài đóng cùng lúc phải thấy kết quả của nhau.
  await tx
    .select({ id: d.id })
    .from(d)
    .where(eq(d.id, documentId))
    .for("update");
  const settled = and(
    eq(d.id, documentId),
    eq(d.status, "hidden"),
    sql`not exists(select 1 from takedown_requests t where t.document_id=${d.id} and t.id<>${id} and t.status in ('received','hidden','countered'))`,
  );
  await tx
    .update(d)
    .set({ status: "removed" })
    .where(and(settled, isNotNull(d.removedAt)));
  await tx
    .update(d)
    .set({ status: "published", hiddenAt: null, hiddenReason: null })
    .where(
      and(
        settled,
        isNull(d.removedAt),
        isNotNull(d.approvedAt),
        action === "restore"
          ? undefined
          : or(eq(d.hiddenReason, ORPHAN_REASON), hiddenByRestoredCase),
      ),
    );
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
        // Bài đã gỡ hẳn theo hồ sơ khác thì không quay về tạm ẩn.
        .where(and(eq(d.id, existing.documentId), ne(d.status, "removed")));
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
          documentId: takedowns.documentId,
          status: takedowns.status,
          hiddenAt: takedowns.hiddenAt,
          counterDeadlineAt: takedowns.counterDeadlineAt,
        });
      return updated;
    }
    if (action === "restore") {
      await settleDocument(tx, existing, action);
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
          documentId: takedowns.documentId,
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
          documentId: takedowns.documentId,
          status: takedowns.status,
          resolvedAt: takedowns.resolvedAt,
        });
      return updated;
    }
    await settleDocument(tx, existing, action);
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
        documentId: takedowns.documentId,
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
      evidence: evidenceOfCase,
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
