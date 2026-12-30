import { and, asc, eq, isNull, ne, sql, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { hashAfterRemoval } from "@/db/projections";
import { courses, documents as d } from "@/db/schema";
import {
  documentViewColumns,
  uploader,
} from "@/modules/document/document.view";

import type { Review } from "./moderation.types";
const clear = sql`not exists(select 1 from takedown_requests t where t.document_id=${d.id} and t.status in ('received','hidden','countered'))`;
/**
 * Ai cũng gửi được yêu cầu gỡ, nên yêu cầu chưa ai xét không khóa bài. Hồ sơ đã
 * tạm ẩn bài hoặc đang có phản đối thì phải giải quyết xong mới gỡ được.
 */
const undisputed = sql`not exists(select 1 from takedown_requests t where t.document_id=${d.id} and t.status in ('hidden','countered'))`;

// Dùng cùng điều kiện khi mở danh sách và khi ghi, phòng hồ sơ mới phát sinh.
const restorable = and(
  eq(d.status, "hidden"),
  isNotNull(d.approvedAt),
  isNull(d.removedAt),
  clear,
);

/** Bài gửi trước đứng trước. */
export function pendingQueue(
  id: string | undefined,
  limit: number,
  offset: number,
  status: "pending" | "restorable" = "pending",
) {
  return db
    .select({
      ...documentViewColumns,
      ...(status === "restorable" && { hiddenReason: d.hiddenReason }),
      uploaderId: d.uploaderId,
      uploaderNickname: uploader.nickname,
    })
    .from(d)
    .innerJoin(courses, eq(courses.slug, d.courseSlug))
    .leftJoin(uploader, eq(uploader.id, d.uploaderId))
    .where(
      and(
        status === "restorable" ? restorable : eq(d.status, "pending"),
        id === undefined ? undefined : eq(d.id, id),
      ),
    )
    .orderBy(asc(d.uploadedAt), d.id)
    .limit(limit)
    .offset(offset);
}
export async function restoreHidden(id: string) {
  const [doc] = await db
    .update(d)
    .set({
      status: "published",
      hiddenAt: null,
      hiddenReason: null,
    })
    .where(and(eq(d.id, id), restorable))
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
      .where(and(eq(d.id, id), eq(d.status, "published")))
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
    .set({
      status: "removed",
      removedAt: new Date(),
      removedBy: actorId,
      fileHash: hashAfterRemoval,
    })
    .where(
      and(
        eq(d.id, id),
        ownerId === null ? undefined : eq(d.uploaderId, ownerId),
        ne(d.status, "removed"),
        ne(d.status, "uploading"),
        undisputed,
      ),
    )
    .returning({ id: d.id });

  return doc;
}
