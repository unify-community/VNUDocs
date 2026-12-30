import {
  storedFormat,
  consentPurpose,
  hashAfterRemoval,
} from "@/db/projections";
import {
  and,
  desc,
  eq,
  inArray,
  isNull,
  lt,
  lte,
  ne,
  or,
  sql,
} from "drizzle-orm";
import { NICKNAME_COOLDOWN_DAYS } from "@/lib/profile";
import { ORPHAN_REASON } from "@/lib/takedown";
import { reserve } from "@/lib/server/quota";
import { Failure } from "@/lib/server/http";
import { getPgError } from "@/lib/server/pg-error";
import { restoreLock, retainLock } from "./retained-lock";
import { db } from "@/db";
import {
  NICKNAME_INDEX,
  adminActions,
  consents,
  documentDownloads,
  feedback,
  rankNotices,
  user,
  avatarUploads,
  documents as d,
  votes,
  bookmarks,
  requests,
  reports,
  session,
  verification,
} from "@/db/schema";
export function reserveAvatar(
  userId: string,
  token: string,
  sizeBytes: number,
) {
  return db.transaction(async (tx) => {
    const warning = await reserve(tx, userId, sizeBytes);
    await tx.insert(avatarUploads).values({ userId, token, sizeBytes });
    return warning;
  });
}
export async function pruneAvatarTickets() {
  await db
    .delete(avatarUploads)
    .where(lt(avatarUploads.createdAt, sql`now()-interval '24 hours'`));
}
export async function pruneExpiredAuthRecords() {
  await db
    .delete(session)
    .where(lt(session.expiresAt, sql`now()-interval '90 days'`));
  await db
    .delete(verification)
    .where(lt(verification.expiresAt, sql`now()-interval '24 hours'`));
}
export function listConsentHistory(id: string, limit: number, offset: number) {
  return db
    .select({
      id: consents.id,
      documentId: consents.documentId,
      docType: consents.docType,
      version: consents.version,
      purpose: consentPurpose,
      action: consents.action,
      createdAt: consents.createdAt,
    })
    .from(consents)
    .where(eq(consents.userId, id))
    .orderBy(desc(consents.createdAt), desc(consents.id))
    .limit(limit)
    .offset(offset);
}
export async function exportAccountData(id: string) {
  const [profile] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      school: user.school,
      faculty: user.faculty,
      cohort: user.cohort,
      nickname: user.nickname,
      nicknameChangedAt: user.nicknameChangedAt,
      avatarUrl: user.avatarUrl,
      role: user.role,
      showOnLeaderboard: user.showOnLeaderboard,
      lock: user.lock,
      createdAt: user.createdAt,
    })
    .from(user)
    .where(eq(user.id, id));
  const [
    consentLogs,
    myDocs,
    myVotes,
    myBookmarks,
    myReqs,
    myReports,
    downloads,
    myRankNotices,
    myFeedback,
    myAdminActions,
  ] = await Promise.all([
    db
      .select({
        documentId: consents.documentId,
        docType: consents.docType,
        version: consents.version,
        purpose: consentPurpose,
        action: consents.action,
        createdAt: consents.createdAt,
      })
      .from(consents)
      .where(eq(consents.userId, id))
      .orderBy(desc(consents.createdAt)),
    db
      .select({
        id: d.id,
        title: d.title,
        courseSlug: d.courseSlug,
        type: d.type,
        format: storedFormat,
        status: d.status,
        uploadedAt: d.uploadedAt,
        approvedAt: d.approvedAt,
        rejectedAt: d.rejectedAt,
      })
      .from(d)
      .where(eq(d.uploaderId, id))
      .orderBy(desc(d.uploadedAt)),
    db
      .select({
        documentId: votes.documentId,
        value: votes.value,
        votedAt: votes.votedAt,
      })
      .from(votes)
      .where(eq(votes.userId, id)),
    db
      .select({
        documentId: bookmarks.documentId,
        createdAt: bookmarks.createdAt,
      })
      .from(bookmarks)
      .where(eq(bookmarks.userId, id)),
    db
      .select({
        courseSlug: requests.courseSlug,
        createdAt: requests.createdAt,
      })
      .from(requests)
      .where(eq(requests.userId, id)),
    db
      .select({
        documentId: reports.documentId,
        reason: reports.reason,
        details: reports.details,
        status: reports.status,
        createdAt: reports.createdAt,
      })
      .from(reports)
      .where(eq(reports.reporterId, id)),
    db
      .select({
        documentId: documentDownloads.documentId,
        createdAt: documentDownloads.createdAt,
      })
      .from(documentDownloads)
      .where(eq(documentDownloads.userId, id)),
    db
      .select({
        term: rankNotices.term,
        kind: rankNotices.kind,
        rank: rankNotices.rank,
        createdAt: rankNotices.createdAt,
      })
      .from(rankNotices)
      .where(eq(rankNotices.userId, id)),
    db
      .select({
        kind: feedback.kind,
        message: feedback.message,
        page: feedback.page,
        imageCount: sql<number>`jsonb_array_length(${feedback.images})`,
        status: feedback.status,
        createdAt: feedback.createdAt,
      })
      .from(feedback)
      .where(eq(feedback.userId, id)),
    db
      .select({
        action: adminActions.action,
        detail: adminActions.detail,
        target: adminActions.target,
        createdAt: adminActions.createdAt,
      })
      .from(adminActions)
      .where(eq(adminActions.actorId, id)),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    profile,
    consentLogs,
    documents: myDocs,
    votes: myVotes,
    bookmarks: myBookmarks,
    documentRequests: myReqs,
    reports: myReports,
    downloads,
    rankNotices: myRankNotices,
    feedback: myFeedback,
    adminActions: myAdminActions,
  };
}
/**
 * Xóa tệp trong kho, gọi trước khi lưu thay đổi. Kho lỗi thì thay đổi bị hủy và
 * người dùng làm lại được, không để ảnh cá nhân nằm lại mà không ai biết.
 */
type RemoveFile = (key: string) => Promise<void>;
export async function deleteAccountData(
  id: string,
  mode: "delete" | "anonymize",
  removeFile: RemoveFile,
) {
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        avatarKey: user.avatarKey,
        email: user.email,
        lock: user.lock,
      })
      .from(user)
      .where(eq(user.id, id))
      .for("update");
    if (!existing) throw new Failure(404, "ACCOUNT");
    await retainLock(tx, existing);
    const keysToDelete: string[] = [];
    if (existing.avatarKey) keysToDelete.push(existing.avatarKey);
    const hasOpenTakedown = sql`exists(select 1 from takedown_requests t where t.document_id=${d.id} and t.status in ('received','hidden','countered'))`;
    // Bài đã gỡ hẳn thì giữ nguyên là đã gỡ.
    await tx
      .update(d)
      .set({ uploaderId: null })
      .where(and(eq(d.uploaderId, id), eq(d.status, "removed")));
    // Always preserve disputed documents, hidden from public view.
    // Có `removed_at` khi đang ẩn nghĩa là người đăng chọn xóa hẳn: đóng xong hồ
    // sơ thì gỡ chứ không đăng lại.
    await tx
      .update(d)
      .set({
        status: "hidden",
        hiddenAt: sql`coalesce(${d.hiddenAt}, now())`,
        hiddenReason: sql`coalesce(${d.hiddenReason}, ${ORPHAN_REASON})`,
        uploaderId: null,
        ...(mode === "delete" ? { removedAt: new Date() } : {}),
      })
      .where(and(eq(d.uploaderId, id), hasOpenTakedown));
    // Khóa tệp chỉ bỏ sau khi kho đã xóa xong, nên kho lỗi thì lượt dọn hằng
    // ngày vẫn xóa tiếp được. Lượt tải dở cũng để lượt dọn đó xóa tệp tạm.
    const removed =
      mode === "delete"
        ? await tx
            .update(d)
            .set({
              status: "removed",
              removedAt: new Date(),
              uploaderId: null,
              fileHash: hashAfterRemoval,
            })
            .where(and(eq(d.uploaderId, id), ne(d.status, "uploading")))
            .returning({ id: d.id, objectKey: d.objectKey })
        : [];
    await tx.update(d).set({ uploaderId: null }).where(eq(d.uploaderId, id));
    const letters = await tx
      .select({ images: feedback.images })
      .from(feedback)
      .where(eq(feedback.userId, id));
    keysToDelete.push(
      ...letters.flatMap(({ images }) => images.map(({ key }) => key)),
    );
    await tx.delete(user).where(eq(user.id, id));
    await Promise.all(keysToDelete.map(removeFile));
    return removed;
  });
}

import type { Onboarding, ProfilePatch } from "./user.types";
/** Hai người gửi cùng lúc cũng chỉ một người giữ được nickname. */
async function rejectTakenNickname<T>(save: PromiseLike<T>) {
  try {
    return await save;
  } catch (err) {
    if (getPgError(err)?.constraint === NICKNAME_INDEX)
      throw new Failure(409, "NICKNAME_TAKEN");
    throw err;
  }
}
/**
 * Lưu hồ sơ. Đổi sang nickname khác thì ghi lại lúc đổi, và chỉ lưu khi đã đủ
 * ngày kể từ lần đổi trước. Kiểm tra ngay trong lệnh ghi nên hai yêu cầu gửi
 * cùng lúc cũng chỉ một cái đổi được.
 */
async function writeProfile(
  tx: Pick<typeof db, "update">,
  id: string,
  patch: ProfilePatch,
) {
  const { nickname } = patch;
  if (nickname === undefined) {
    await tx.update(user).set(patch).where(eq(user.id, id));
    return;
  }
  const saved = await tx
    .update(user)
    .set({
      ...patch,
      nicknameChangedAt: sql`case when ${user.nickname} <> ${nickname} then now() else ${user.nicknameChangedAt} end`,
    })
    .where(
      and(
        eq(user.id, id),
        or(
          isNull(user.nickname),
          eq(user.nickname, nickname),
          isNull(user.nicknameChangedAt),
          lte(
            user.nicknameChangedAt,
            sql`now() - ${NICKNAME_COOLDOWN_DAYS} * interval '1 day'`,
          ),
        ),
      ),
    )
    .returning({ id: user.id });
  if (saved.length === 0) throw new Failure(409, "NICKNAME_COOLDOWN");
}
export function updateProfile(id: string, patch: ProfilePatch) {
  return rejectTakenNickname(writeProfile(db, id, patch));
}
export async function findUser(id: string) {
  const [u] = await db.select().from(user).where(eq(user.id, id));

  return u;
}
export async function findAvatarKey(id: string) {
  const [u] = await db
    .select({ avatarKey: user.avatarKey })
    .from(user)
    .where(
      and(
        eq(user.id, id),
        sql`(select action from consent_logs
      where user_id=${user.id} and doc_type='privacy'
      order by created_at desc limit 1)='accepted'`,
      ),
    );
  return u?.avatarKey ?? null;
}
export async function updateAvatar(
  id: string,
  avatarKey: string | null,
  avatarUrl: string | null,
  removeFile: RemoveFile,
  token?: string,
) {
  await db.transaction(async (tx) => {
    let avatarBytes = 0;
    if (avatarKey) {
      const [ticket] = await tx
        .update(avatarUploads)
        .set({ confirmed: true })
        .where(
          and(
            eq(avatarUploads.token, token!),
            eq(avatarUploads.userId, id),
            eq(avatarUploads.confirmed, false),
          ),
        )
        .returning();
      if (!ticket) throw new Failure(409, "AVATAR_TICKET_USED");
      avatarBytes = ticket.sizeBytes;
    }
    const [prev] = await tx
      .select({ avatarKey: user.avatarKey })
      .from(user)
      .where(eq(user.id, id))
      .for("update");
    if (!prev) throw new Failure(404, "USER");
    await tx
      .update(user)
      .set({ avatarKey, avatarUrl, avatarBytes })
      .where(eq(user.id, id));
    if (prev.avatarKey) await removeFile(prev.avatarKey);
  });
}
export async function latestConsent(
  id: string,
  tx: Pick<typeof db, "selectDistinctOn"> = db,
) {
  return tx
    .selectDistinctOn([consents.docType])
    .from(consents)
    .where(
      and(
        eq(consents.userId, id),
        inArray(consents.docType, ["terms", "privacy"]),
      ),
    )
    .orderBy(consents.docType, desc(consents.createdAt));
}
export async function withdrawPrivacy(id: string) {
  await db.transaction(async (tx) => {
    // Serialize against profile updates and preserve the original consent evidence.
    await tx
      .update(user)
      .set({ showOnLeaderboard: false })
      .where(eq(user.id, id));
    const [prev] = await tx
      .select()
      .from(consents)
      .where(and(eq(consents.userId, id), eq(consents.docType, "privacy")))
      .orderBy(desc(consents.createdAt))
      .limit(1);
    if (prev?.action === "accepted") {
      await tx.insert(consents).values({
        userId: id,
        docType: "privacy",
        version: prev.version,
        action: "withdrawn",
        createdAt: sql`clock_timestamp()`,
      });
    }
  });
}
export async function saveProfile(
  id: string,
  input: Onboarding,
  version: string,
) {
  const save = db.transaction(async (tx) => {
    await restoreLock(tx, id);
    await writeProfile(tx, id, {
      school: input.school,
      nickname: input.nickname,
      faculty: input.faculty,
      cohort: input.cohort,
      showOnLeaderboard: input.showOnLeaderboard,
    });
    // Đã đồng ý bản này rồi thì không ghi thêm dòng nào.
    const logs = await latestConsent(id, tx);
    const missing = ["terms", "privacy"].filter(
      (docType) =>
        !logs.some(
          (log) =>
            log.docType === docType &&
            log.version === version &&
            log.action === "accepted",
        ),
    );
    if (missing.length === 0) return;
    await tx.insert(consents).values(
      missing.map((docType) => ({
        userId: id,
        docType,
        version,
        action: "accepted",
        createdAt: sql`clock_timestamp()`,
      })),
    );
  });
  return rejectTakenNickname(save);
}
