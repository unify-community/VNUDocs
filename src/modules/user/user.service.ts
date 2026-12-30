import { session } from "@/modules/auth/auth.service";
import { Failure } from "@/lib/server/http";
import { rate } from "@/lib/server/rate-limit";
import { markAdmin } from "@/lib/server/security-log";
import {
  readTicket,
  signTicket,
  toImageMeta,
  toKeyMime,
} from "@/lib/server/upload-ticket";
import { isFacultyOf } from "@/lib/faculties";
import { TERMS_VERSION } from "@/lib/legal";
import { getNicknameUnlockAt } from "@/lib/profile";
import type { AccountLock, School } from "@/lib/types";
import {
  putObject,
  copyObjectAndCheck,
  inlineImage,
  remove,
} from "@/lib/server/storage";
import { clearRemovedFile } from "@/modules/document/document.repository";
import { z } from "zod";
import {
  findUser,
  findAvatarKey,
  latestConsent,
  saveProfile,
  updateProfile,
  withdrawPrivacy,
  updateAvatar,
  reserveAvatar,
  listConsentHistory,
  exportAccountData,
  deleteAccountData,
} from "./user.repository";
import type { Access, Onboarding, ProfilePatch } from "./user.types";
import {
  onboardingSchema,
  profilePatchSchema,
  avatarUploadSchema,
  avatarConfirmSchema,
  deleteAccountSchema,
} from "./user.schema";
function isLocked(lock: AccountLock | null) {
  if (!lock || lock.level === "warning") return false;
  return (
    lock.level === "permanent" ||
    !lock.unlockAt ||
    Date.parse(lock.unlockAt) > Date.now()
  );
}
/** Tài khoản bị khóa chỉ được rút tên khỏi bảng xếp hạng. */
export function canPatchWhileLocked(patch: ProfilePatch) {
  const changed = Object.entries(patch).filter(
    ([, value]) => value !== undefined,
  );
  return changed.length === 1 && patch.showOnLeaderboard === false;
}
export async function member(req: Request, mode: Access = "active") {
  const id = await session(req);
  const u = id ? await findUser(id) : undefined;
  if (!id || !u) throw new Failure(401, "LOGIN_REQUIRED");
  const logs = await latestConsent(id);
  const ready =
    !!u.school &&
    logs.length === 2 &&
    logs.every((l) => l.version === TERMS_VERSION && l.action === "accepted");
  if (
    mode !== "profile" &&
    (!ready ||
      (mode !== "reader" && isLocked(u.lock)) ||
      (mode === "admin" && u.role !== "admin"))
  )
    throw new Failure(403, "ACCESS_DENIED");
  if (mode === "admin") markAdmin(req, id);
  return {
    id,
    nickname: u.nickname,
    nicknameUnlockAt: getNicknameUnlockAt(
      u.nicknameChangedAt ?? null,
      Date.now(),
    ),
    school: u.school,
    faculty: u.faculty,
    cohort: u.cohort,
    avatarUrl: u.avatarUrl,
    role: u.role,
    lock: u.lock,
    showOnLeaderboard: u.showOnLeaderboard,
    ready,
  };
}
/** Bị khóa vẫn được đồng ý lại với điều khoản mới, miễn giữ nguyên hồ sơ. */
function keepsProfile(
  current: Awaited<ReturnType<typeof member>>,
  input: Onboarding,
) {
  return (
    input.school === current.school &&
    input.nickname === current.nickname &&
    input.faculty === current.faculty &&
    input.cohort === current.cohort &&
    (!input.showOnLeaderboard || current.showOnLeaderboard)
  );
}
export async function onboard(req: Request) {
  const current = await member(req, "profile");
  const { id } = current;
  await rate("onboard", id, 10);
  const input = onboardingSchema.parse(await req.json());
  if (isLocked(current.lock) && !keepsProfile(current, input))
    throw new Failure(403, "ACCESS_DENIED");
  await saveProfile(id, input, TERMS_VERSION);
  return member(req, "profile");
}
/** Sửa hồ sơ đã có, không ghi thêm lần đồng ý nào. */
export async function patchAccount(req: Request) {
  const { id, lock, ...current } = await member(req, "reader");
  await rate("profile", id, 20);
  const patch = profilePatchSchema.parse(await req.json());
  if (isLocked(lock) && !canPatchWhileLocked(patch))
    throw new Failure(403, "ACCESS_DENIED");
  // Hồ sơ cũ có khoa tự ghi vẫn sửa được phần khác; đổi trường hay khoa thì phải khớp.
  if (patch.school !== undefined || patch.faculty !== undefined) {
    const school = patch.school ?? (current.school as School | null);
    const faculty = patch.faculty ?? current.faculty ?? "";
    if (school === null || !isFacultyOf(school, faculty))
      throw new Failure(400, "INVALID_FACULTY");
  }
  await updateProfile(id, patch);
  return member(req, "profile");
}
export async function withdraw(req: Request) {
  const { id } = await member(req, "profile");
  await rate("withdraw", id, 10);
  await withdrawPrivacy(id);
}
export async function consentHistory(req: Request) {
  const { id } = await member(req, "profile");
  const { limit, offset } = z
    .object({
      limit: z.coerce.number().int().min(1).max(100).default(20),
      offset: z.coerce.number().int().min(0).max(100000).default(0),
    })
    .parse(Object.fromEntries(new URL(req.url).searchParams));
  return listConsentHistory(id, limit, offset);
}
export async function exportAccount(req: Request) {
  const { id } = await member(req, "profile");
  await rate("export", id, 5);
  return exportAccountData(id);
}
export async function deleteAccount(req: Request) {
  const { id } = await member(req, "profile");
  await rate("delete-account", id, 5);
  const { documents } = deleteAccountSchema.parse(await req.json());
  const deleted = await deleteAccountData(id, documents);
  for (const key of deleted.keys) {
    await remove(key).catch(() => {});
  }
  for (const { id: documentId, objectKey } of deleted.documents) {
    if (objectKey === null) continue;
    // Tài khoản đã xóa xong nên không báo lỗi, lượt dọn hằng ngày sẽ làm tiếp.
    await remove(objectKey)
      .then(() => clearRemovedFile(documentId))
      .catch((err: unknown) =>
        console.error(
          "deleteAccount error",
          err instanceof Error ? err.name : "unknown",
        ),
      );
  }
}
export async function beginAvatarUpload(req: Request) {
  const actor = await member(req);
  const input = avatarUploadSchema.parse(await req.json());
  await rate("avatar", actor.id, 10);
  const token = crypto.randomUUID();
  const meta = toImageMeta(input.filename);
  const sourceKey = "tmp/avatar/" + actor.id + "/" + token;
  const url = await putObject(sourceKey, meta.mime, input.sizeBytes);
  const storageWarning = await reserveAvatar(actor.id, token, input.sizeBytes);
  const ticket = signTicket("avatar", {
    userId: actor.id,
    token,
    ...meta,
    sizeBytes: input.sizeBytes,
  });
  return { url, mime: meta.mime, ticket, storageWarning };
}
export async function confirmAvatarUpload(req: Request) {
  const actor = await member(req);
  const { ticket } = avatarConfirmSchema.parse(await req.json());
  const data = readTicket("avatar", ticket, actor.id);
  const sourceKey = "tmp/avatar/" + actor.id + "/" + data.token;
  const targetKey =
    "avatars/" + actor.id + "/" + crypto.randomUUID() + "." + data.ext;
  try {
    await copyObjectAndCheck(sourceKey, targetKey, data.sizeBytes, data.format);
    const avatarUrl =
      "/api/users/" +
      encodeURIComponent(actor.id) +
      "/avatar?v=" +
      data.token.slice(0, 8);
    const prevKey = await updateAvatar(
      actor.id,
      targetKey,
      avatarUrl,
      data.token,
    );
    if (prevKey) await remove(prevKey).catch(() => {});
    await remove(sourceKey).catch(() => {});
    return { avatarUrl };
  } catch (err) {
    await remove(targetKey).catch(() => {});
    throw err;
  }
}
export async function deleteAvatar(req: Request) {
  const actor = await member(req, "profile");
  const prevKey = await updateAvatar(actor.id, null, null);
  if (prevKey) await remove(prevKey).catch(() => {});
}
export async function getAvatarUrl(userId: string) {
  const key = await findAvatarKey(userId);
  if (!key) throw new Failure(404, "AVATAR");
  return inlineImage(key, toKeyMime(key));
}
