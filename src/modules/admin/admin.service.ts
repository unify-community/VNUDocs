import { member } from "@/modules/user/user.service";
import { updateAvatar } from "@/modules/user/user.repository";
import { remove } from "@/lib/server/storage";
import { STORAGE_LIMIT } from "@/lib/server/quota";
import { toSchool } from "@/modules/document/document.view";
import type { AdminStats } from "@/lib/admin-stats";
import type { School } from "@/lib/types";
import { Failure } from "@/lib/server/http";
import { noteAdmin } from "@/lib/server/security-log";
import { pendingQueue } from "@/modules/moderation/moderation.repository";
import { reportQueue } from "@/modules/report/report.repository";
import { listOpenCases } from "@/modules/takedown/takedown.repository";
import * as repo from "./admin.repository";
import {
  adminListSchema,
  sanctionSchema,
  schoolCreateSchema,
  schoolUpdateSchema,
  courseCreateSchema,
  courseUpdateSchema,
} from "./admin.schema";

/** Số việc mỗi loại mà trang tổng quan liệt kê, phần còn lại xem ở trang riêng. */
const QUEUE_DOCUMENTS = 20;
const QUEUE_REPORTS = 20;
const QUEUE_CASES = 100;

/** Số liệu và việc cần làm. Không có thông tin cá nhân của bên yêu cầu. */
export async function overview(req: Request) {
  await member(req, "admin");
  const [counts, documents, reports, cases] = await Promise.all([
    repo.getOverviewCounts(),
    pendingQueue(undefined, QUEUE_DOCUMENTS, 0),
    reportQueue({ status: "open" }, QUEUE_REPORTS, 0),
    listOpenCases(QUEUE_CASES),
  ]);
  return {
    ...counts,
    queue: {
      documents: documents.map(({ id, title, type, uploadedAt }) => ({
        id,
        title,
        type,
        uploadedAt,
      })),
      reports: reports.map(({ id, documentId, title, reason, createdAt }) => ({
        id,
        documentId,
        title,
        reason,
        createdAt,
      })),
      cases,
    },
  };
}

/** Số liệu của cả kho cho biểu đồ, không có thông tin cá nhân. */
export async function stats(req: Request): Promise<AdminStats> {
  await member(req, "admin");
  const { schools, ...rest } = await repo.getStats();
  // Trường giao diện chưa có tên thì gộp vào trường khác.
  const counts = new Map<School, number>();
  for (const { school, count } of schools) {
    const code = toSchool(school);
    counts.set(code, (counts.get(code) ?? 0) + count);
  }
  return {
    ...rest,
    storageLimit: STORAGE_LIMIT,
    schools: [...counts]
      .map(([school, count]) => ({ school, count }))
      .toSorted((a, b) => b.count - a.count),
  };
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

/** Chỉ quản trị viên xem được, kể cả khi người đó không hiện tên trên bảng. */
export async function userDocuments(req: Request, userId: string) {
  await member(req, "admin");
  const { limit, offset } = adminListSchema.parse(
    Object.fromEntries(new URL(req.url).searchParams),
  );
  return repo.listUserDocuments(userId, limit, offset);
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
  noteAdmin(req, input.level);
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
