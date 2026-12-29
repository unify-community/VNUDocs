import { createHmac, timingSafeEqual } from "node:crypto";
import { session } from "@/modules/auth/auth.service";
import { Failure } from "@/lib/server/http";
import { rate } from "@/lib/server/rate-limit";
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
type AvatarTicket = {
  userId: string;
  token: string;
  format: "png" | "jpeg" | "webp";
  mime: "image/png" | "image/jpeg" | "image/webp";
  ext: "png" | "jpg" | "webp";
  sizeBytes: number;
  exp: number;
};
function avatarMeta(filename: string) {
  const ext = filename.split(".").pop()!.toLowerCase();
  if (ext === "png")
    return {
      format: "png" as const,
      mime: "image/png" as const,
      ext: "png" as const,
    };
  if (ext === "webp")
    return {
      format: "webp" as const,
      mime: "image/webp" as const,
      ext: "webp" as const,
    };
  return {
    format: "jpeg" as const,
    mime: "image/jpeg" as const,
    ext: "jpg" as const,
  };
}
function signTicket(payload: AvatarTicket) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", process.env.BETTER_AUTH_SECRET!)
    .update("avatar:" + body)
    .digest("base64url");
  return body + "." + sig;
}
function readTicket(ticket: string, userId: string): AvatarTicket {
  const [body, sig] = ticket.split(".");
  if (!body || !sig) throw new Failure(400, "AVATAR_TICKET");
  const expected = createHmac("sha256", process.env.BETTER_AUTH_SECRET!)
    .update("avatar:" + body)
    .digest();
  const actual = Buffer.from(sig, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    throw new Failure(400, "AVATAR_TICKET");
  let parsed: AvatarTicket;
  try {
    parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    throw new Failure(400, "AVATAR_TICKET");
  }
  if (parsed.userId !== userId || parsed.exp < Date.now())
    throw new Failure(400, "AVATAR_TICKET");
  return parsed;
}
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
  const keys = await deleteAccountData(id, documents);
  for (const key of keys) {
    await remove(key).catch(() => {});
  }
}
export async function beginAvatarUpload(req: Request) {
  const actor = await member(req);
  const input = avatarUploadSchema.parse(await req.json());
  await rate("avatar", actor.id, 10);
  const token = crypto.randomUUID();
  const meta = avatarMeta(input.filename);
  const sourceKey = "tmp/avatar/" + actor.id + "/" + token;
  const url = await putObject(sourceKey, meta.mime, input.sizeBytes);
  const storageWarning = await reserveAvatar(actor.id, token, input.sizeBytes);
  const ticket = signTicket({
    userId: actor.id,
    token,
    ...meta,
    sizeBytes: input.sizeBytes,
    exp: Date.now() + 15 * 60 * 1000,
  });
  return { url, mime: meta.mime, ticket, storageWarning };
}
export async function confirmAvatarUpload(req: Request) {
  const actor = await member(req);
  const { ticket } = avatarConfirmSchema.parse(await req.json());
  const data = readTicket(ticket, actor.id);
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
  const mime = key.endsWith(".png")
    ? "image/png"
    : key.endsWith(".webp")
      ? "image/webp"
      : "image/jpeg";
  return inlineImage(key, mime);
}
