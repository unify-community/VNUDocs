import { member } from "@/modules/user/user.service";
import { updateAvatar } from "@/modules/user/user.repository";
import { remove } from "@/lib/server/storage";
import { Failure } from "@/lib/server/http";
import * as repo from "./admin.repository";
import {
  adminListSchema,
  sanctionSchema,
  schoolCreateSchema,
  schoolUpdateSchema,
  courseCreateSchema,
  courseUpdateSchema,
} from "./admin.schema";

export async function overview(req: Request) {
  await member(req, "admin");
  return repo.getOverviewCounts();
}

export async function requestsQueue(req: Request) {
  await member(req, "admin");
  const { school, limit, offset } = adminListSchema.parse(
    Object.fromEntries(new URL(req.url).searchParams),
  );
  return repo.listCourseRequests(school, limit, offset);
}

export async function usersQueue(req: Request) {
  await member(req, "admin");
  const { q, school, limit, offset } = adminListSchema.parse(
    Object.fromEntries(new URL(req.url).searchParams),
  );
  return repo.listUsers(q, school, limit, offset);
}

export async function userSanctionHistory(req: Request, userId: string) {
  await member(req, "admin");
  return repo.listUserSanctions(userId);
}

export async function sanctionUser(req: Request, userId: string) {
  const admin = await member(req, "admin");
  const input = sanctionSchema.parse(await req.json());
  if (
    admin.id === userId &&
    (input.level === "temporary" || input.level === "permanent")
  )
    throw new Failure(400, "SELF_LOCK");
  let unlockAt: Date | null = null;
  if (input.level === "temporary") {
    unlockAt = new Date(input.unlockAt);
    if (unlockAt.getTime() <= Date.now())
      throw new Failure(400, "INVALID_UNLOCK_AT");
  }
  return repo.applySanction(userId, admin.id, {
    level: input.level,
    reason: input.reason,
    unlockAt,
    appealNote: input.level === "lifted" ? input.appealNote : undefined,
    appealStatus: input.level === "lifted" ? input.appealStatus : undefined,
  });
}

export async function removeUserAvatar(req: Request, userId: string) {
  await member(req, "admin");
  const prevKey = await updateAvatar(userId, null, null);
  if (prevKey) await remove(prevKey).catch(() => {});
}

export async function addSchool(req: Request) {
  await member(req, "admin");
  const { code, name } = schoolCreateSchema.parse(await req.json());
  return repo.createSchool(code, name);
}

export async function editSchool(req: Request, code: string) {
  await member(req, "admin");
  const { name } = schoolUpdateSchema.parse(await req.json());
  return repo.updateSchool(code, name);
}

export async function addCourse(req: Request) {
  await member(req, "admin");
  const input = courseCreateSchema.parse(await req.json());
  return repo.createCourse(input);
}

export async function editCourse(req: Request, slug: string) {
  await member(req, "admin");
  const input = courseUpdateSchema.parse(await req.json());
  return repo.updateCourse(slug, input);
}
