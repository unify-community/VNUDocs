import { session } from "@/modules/auth/auth.service";
import { Failure } from "@/lib/server/http";
import { findUser, latestConsent, saveProfile } from "./user.repository";
import type { Access } from "./user.types";
import { onboardingSchema } from "./user.schema";
export const version = "v1.0";
export async function member(req: Request, mode: Access = "active") {
  const id = await session(req);
  const u = id ? await findUser(id) : undefined;
  if (!id || !u) throw new Failure(401, "LOGIN_REQUIRED");
  const logs = await latestConsent(id);
  const ready =
    !!u.school &&
    logs.length === 2 &&
    logs.every((l) => l.version === version && l.action === "accepted");
  const locked =
    u.lock &&
    u.lock.level !== "warning" &&
    (u.lock.level === "permanent" ||
      !u.lock.unlockAt ||
      Date.parse(u.lock.unlockAt) > Date.now());
  if (
    mode !== "profile" &&
    (!ready || locked || (mode === "admin" && u.role !== "admin"))
  )
    throw new Failure(403, "ACCESS_DENIED");
  return {
    id,
    nickname: u.nickname,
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
export async function onboard(req: Request) {
  const { id } = await member(req, "profile");
  const input = onboardingSchema.parse(await req.json());
  await saveProfile(id, input, version);
  return member(req, "profile");
}
