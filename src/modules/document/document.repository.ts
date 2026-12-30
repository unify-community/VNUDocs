import { storedFormat, storedMime } from "@/db/projections";
import { and, desc, eq, gt, lt, inArray, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { reserve } from "@/lib/server/quota";
import {
  documentDownloads,
  documents as d,
  courses,
  documentTags,
  tags,
  consents,
} from "@/db/schema";
export async function courseExists(slug: string) {
  const [course] = await db
    .select({ slug: courses.slug })
    .from(courses)
    .where(eq(courses.slug, slug));
  return !!course;
}
export async function insertUpload(
  data: typeof d.$inferInsert & { id: string; uploaderId: string },
  names: string[],
) {
  return db.transaction(async (tx) => {
    const warning = await reserve(tx, data.uploaderId, data.sizeBytes);
    await tx.insert(d).values(data);
    if (names.length) {
      await tx
        .insert(tags)
        .values(names.map((name) => ({ name })))
        .onConflictDoNothing();
      await tx
        .insert(documentTags)
        .values(names.map((tag) => ({ tag, documentId: data.id })));
    }
    return warning;
  });
}
function ownedUpload(id: string, ownerId: string) {
  return and(
    eq(d.id, id),
    eq(d.uploaderId, ownerId),
    eq(d.status, "uploading"),
    gt(d.uploadedAt, sql`now()-interval '15 minutes'`),
  );
}
export async function findUpload(id: string, ownerId: string) {
  const [doc] = await db
    .select({
      sizeBytes: d.sizeBytes,
      format: storedFormat,
      extension: d.extension,
    })
    .from(d)
    .where(ownedUpload(id, ownerId));
  return doc;
}
export function discardUpload(id: string, ownerId: string) {
  return db.delete(d).where(ownedUpload(id, ownerId));
}

export function isHashConflict(err: unknown): boolean {
  if (err instanceof Error && err.cause) return isHashConflict(err.cause);
  return (
    !!err &&
    typeof err === "object" &&
    "code" in err &&
    err.code === "23505" &&
    "constraint" in err &&
    err.constraint === "documents_active_hash_unique"
  );
}

export async function confirmUpload(
  id: string,
  ownerId: string,
  key: string,
  version: string,
  fileHash: string,
) {
  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(d)
      .set({
        status: "pending",
        objectKey: key,
        fileHash,
      })
      .where(ownedUpload(id, ownerId))
      .returning({ id: d.id });
    if (!updated) return false;
    await tx.insert(consents).values({
      userId: ownerId,
      documentId: id,
      docType: "upload_commitment",
      version,
      action: "accepted",
    });

    return true;
  });
}
export function incrementDownload(
  id: string,
  tx: Pick<typeof db, "update"> = db,
) {
  return tx
    .update(d)
    .set({ downloadCount: sql`${d.downloadCount}+1` })
    .where(and(eq(d.id, id), eq(d.status, "published")));
}
/** Khóa chính của bảng chặn lượt thứ hai, kể cả khi bấm nhiều lần cùng lúc. */
export function recordDownload(documentId: string, userId: string) {
  return db.transaction(async (tx) => {
    const added = await tx
      .insert(documentDownloads)
      .values({ documentId, userId })
      .onConflictDoNothing()
      .returning({ documentId: documentDownloads.documentId });
    if (added.length) await incrementDownload(documentId, tx);
  });
}
/** Bài ở mọi trạng thái, nơi gọi tự kiểm tra quyền xem. */
export async function findFile(id: string) {
  const [doc] = await db
    .select({
      status: d.status,
      uploaderId: d.uploaderId,
      objectKey: d.objectKey,
      mime: storedMime,
    })
    .from(d)
    .where(eq(d.id, id));
  return doc;
}
export async function findDownload(id: string) {
  const [doc] = await db
    .select()
    .from(d)
    .where(and(eq(d.id, id), inArray(d.status, ["pending", "published"])));

  return doc;
}
const expired = and(
  eq(d.status, "uploading"),
  lt(d.uploadedAt, sql`now()-interval '24 hours'`),
);

export function expiredUploads() {
  return db.select({ id: d.id }).from(d).where(expired).limit(100);
}
export function deleteExpired(id: string) {
  return db.delete(d).where(and(eq(d.id, id), expired));
}
const noOpenCase = sql`not exists(select 1 from takedown_requests t where t.document_id=${d.id} and t.status in ('received','hidden','countered'))`;
const rejectedExpired = and(
  eq(d.status, "rejected"),
  lt(d.rejectedAt, sql`now()-interval '30 days'`),
  isNotNull(d.objectKey),
  noOpenCase,
);
export function expiredRejected() {
  return db
    .select({ id: d.id, objectKey: d.objectKey })
    .from(d)
    .where(rejectedExpired)
    .limit(100);
}
const removedWithFile = and(
  eq(d.status, "removed"),
  isNotNull(d.objectKey),
  noOpenCase,
);
export function removedFiles(id?: string) {
  return db
    .select({ id: d.id, objectKey: d.objectKey })
    .from(d)
    .where(and(removedWithFile, id === undefined ? undefined : eq(d.id, id)))
    .limit(100);
}
export function clearRemovedFile(id: string) {
  return db
    .update(d)
    .set({ objectKey: null })
    .where(and(eq(d.id, id), removedWithFile));
}
export async function findDuplicateHash(fileHash: string) {
  const [dup] = await db
    .select({ id: d.id, status: d.status })
    .from(d)
    .where(
      and(
        eq(d.fileHash, fileHash),
        inArray(d.status, ["published", "pending", "hidden", "removed"]),
      ),
    )
    .limit(1);
  return dup ?? null;
}
export function myDocuments(
  ownerId: string,
  status: string | undefined,
  limit: number,
  offset: number,
) {
  return db
    .select({
      id: d.id,
      title: d.title,
      type: d.type,
      format: storedFormat,
      status: d.status,
      courseSlug: d.courseSlug,
      lecturer: d.lecturer,
      studyTerm: d.studyTerm,
      pageCount: d.pageCount,
      sizeBytes: d.sizeBytes,
      downloadCount: d.downloadCount,
      uploadedAt: d.uploadedAt,
      approvedAt: d.approvedAt,
      rejectedAt: d.rejectedAt,
      rejectionReason: d.rejectionReason,
      hiddenAt: d.hiddenAt,
      hiddenReason: d.hiddenReason,
      hasFile: sql<boolean>`${d.objectKey} is not null`,
      // Yêu cầu mới nhận, chưa ai xét thì người đăng vẫn xóa được bài.
      // Ghi rõ `documents.id`: chỉ đọc một bảng thì Drizzle bỏ tên bảng, "id" sẽ
      // thành mã của chính hồ sơ gỡ bỏ.
      hasOpenTakedown: sql<boolean>`exists(select 1 from takedown_requests t where t.document_id=documents.id and t.status in ('hidden','countered'))`,
      tags: sql<
        string[]
      >`array(select tag from document_tags where document_id=${d.id} order by tag)`,
    })
    .from(d)
    .where(
      and(
        eq(d.uploaderId, ownerId),
        status
          ? eq(d.status, status as typeof d.$inferSelect.status)
          : undefined,
      ),
    )
    .orderBy(desc(d.uploadedAt), d.id)
    .limit(limit)
    .offset(offset);
}
export async function resubmitDocument(
  id: string,
  ownerId: string,
  data: {
    title: string;
    courseSlug: string;
    type: "note" | "slide" | "exam" | "lab";
    lecturer?: string | null;
    studyTerm?: string | null;
    pageCount?: number | null;
  },
  names: string[],
  version: string,
) {
  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(d)
      .set({
        title: data.title,
        courseSlug: data.courseSlug,
        type: data.type,
        lecturer: data.lecturer ?? null,
        studyTerm: data.studyTerm ?? null,
        pageCount: data.pageCount ?? null,
        status: "pending",
        rejectedAt: null,
        rejectionReason: null,
      })
      .where(
        and(
          eq(d.id, id),
          eq(d.uploaderId, ownerId),
          eq(d.status, "rejected"),
          isNotNull(d.objectKey),
          gt(d.rejectedAt, sql`now()-interval '30 days'`),
          noOpenCase,
        ),
      )
      .returning({ id: d.id, status: d.status });
    if (!updated) return null;
    await tx.delete(documentTags).where(eq(documentTags.documentId, id));
    if (names.length) {
      await tx
        .insert(tags)
        .values(names.map((name) => ({ name })))
        .onConflictDoNothing();
      await tx
        .insert(documentTags)
        .values(names.map((tag) => ({ tag, documentId: id })));
    }
    await tx.insert(consents).values({
      userId: ownerId,
      documentId: id,
      docType: "upload_commitment",
      version,
      action: "accepted",
      createdAt: sql`clock_timestamp()`,
    });
    return updated;
  });
}
export function clearRejectedFiles(id: string) {
  return db
    .update(d)
    .set({ objectKey: null })
    .where(and(eq(d.id, id), rejectedExpired));
}
