import { and, eq, gt, lt, inArray, or, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import {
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
  data: typeof d.$inferInsert & { id: string },
  names: string[],
) {
  await db.transaction(async (tx) => {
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
  const [doc] = await db.select().from(d).where(ownedUpload(id, ownerId));
  return doc;
}
export async function confirmUpload(
  id: string,
  ownerId: string,
  key: string,
  version: string,
  fileHash: string | null,
  permissionEvidenceKey: string | null,
) {
  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(d)
      .set({
        status: "pending",
        objectKey: key,
        fileHash,
        permissionEvidenceKey,
      })
      .where(ownedUpload(id, ownerId))
      .returning({ id: d.id });
    if (!updated) return false;
    await tx.insert(consents).values({
      userId: ownerId,
      documentId: id,
      docType: "upload_commitment",
      version,
      purpose: "upload",
      action: "accepted",
    });

    return true;
  });
}
export function incrementDownload(id: string) {
  return db
    .update(d)
    .set({ downloadCount: sql`${d.downloadCount}+1` })
    .where(and(eq(d.id, id), eq(d.status, "published")));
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
  lt(d.uploadedAt, sql`now()-interval '1 hour'`),
);

export function expiredUploads() {
  return db
    .select({ id: d.id, evidenceFormat: d.evidenceFormat })
    .from(d)
    .where(expired)
    .limit(100);
}
export function deleteExpired(id: string) {
  return db.delete(d).where(and(eq(d.id, id), expired));
}
const rejectedExpired = and(
  eq(d.status, "rejected"),
  lt(d.rejectedAt, sql`now()-interval '30 days'`),
  or(isNotNull(d.objectKey), isNotNull(d.permissionEvidenceKey)),
);
export function expiredRejected() {
  return db
    .select({
      id: d.id,
      objectKey: d.objectKey,
      permissionEvidenceKey: d.permissionEvidenceKey,
    })
    .from(d)
    .where(rejectedExpired)
    .limit(100);
}
export function clearRejectedFiles(id: string) {
  return db
    .update(d)
    .set({ objectKey: null, permissionEvidenceKey: null })
    .where(and(eq(d.id, id), rejectedExpired));
}
