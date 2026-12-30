import { z } from "zod";
import type { AdminFeedback } from "@/lib/feedback";
import { Failure } from "@/lib/server/http";
import { rate } from "@/lib/server/rate-limit";
import { noteAdmin } from "@/lib/server/security-log";
import { inlineImage, putObject } from "@/lib/server/storage";
import {
  dropObjects,
  removeObjects,
  takeUploads,
  toSourceKey,
} from "@/lib/server/take-uploads";
import { signTicket, toImageMeta, toKeyMime } from "@/lib/server/upload-ticket";
import { member } from "@/modules/user/user.service";
import * as repo from "./feedback.repository";
import {
  feedbackChangeSchema,
  feedbackImageSchema,
  feedbackListSchema,
  feedbackSchema,
} from "./feedback.schema";

/** Trần riêng, nằm trong phần R2 còn trống phía trên trần của tài liệu. */
export const FEEDBACK_STORAGE_LIMIT = 200_000_000;
const PER_DAY = 10;

async function assertRoom(sizeBytes: number) {
  if (
    sizeBytes > 0 &&
    (await repo.getFeedbackBytes()) + sizeBytes > FEEDBACK_STORAGE_LIMIT
  )
    throw new Failure(507, "FEEDBACK_STORAGE_FULL");
}
async function assertDailyRoom(userId: string) {
  if ((await repo.countRecentFeedback(userId)) >= PER_DAY)
    throw new Failure(429, "FEEDBACK_LIMIT");
}

export async function beginFeedbackImage(req: Request) {
  const { id: userId } = await member(req);
  const { filename, sizeBytes } = feedbackImageSchema.parse(await req.json());
  await rate("feedback-image", userId, 12);
  await assertDailyRoom(userId);
  await assertRoom(sizeBytes);
  const token = crypto.randomUUID();
  const meta = toImageMeta(filename);
  return {
    url: await putObject(
      toSourceKey("feedback", userId, token),
      meta.mime,
      sizeBytes,
    ),
    mime: meta.mime,
    ticket: signTicket("feedback", { userId, token, ...meta, sizeBytes }),
  };
}

export async function sendFeedback(req: Request) {
  const { id: userId } = await member(req);
  await rate("feedback", userId, 5);
  const { images, ...input } = feedbackSchema.parse(await req.json());
  await assertDailyRoom(userId);
  const taken = await takeUploads({
    purpose: "feedback",
    folder: "feedback",
    userId,
    items: images.map((ticket) => ({ ticket, alt: "" })),
    assertRoom,
  });
  try {
    return await repo.insertFeedback({
      ...input,
      userId,
      images: taken,
      imageBytes: taken.reduce((sum, { bytes }) => sum + bytes, 0),
    });
  } catch (error) {
    await dropObjects(taken);
    throw error;
  }
}

type Row = Awaited<ReturnType<typeof repo.listFeedback>>[number];
/** Khóa trong kho dừng lại ở đây, ngoài chỉ thấy địa chỉ của web. */
const toView = ({
  images,
  senderId,
  senderNickname,
  senderSchool,
  createdAt,
  handledAt,
  ...row
}: Row): AdminFeedback => ({
  ...row,
  createdAt: createdAt.toISOString(),
  handledAt: handledAt?.toISOString() ?? null,
  sender: { id: senderId, nickname: senderNickname, school: senderSchool },
  images: images.map(({ id }) => ({
    id,
    url: `/api/admin/feedback/${row.id}/images/${id}`,
  })),
});

export async function adminFeedback(req: Request) {
  await member(req, "admin");
  const { limit, offset, ...filter } = feedbackListSchema.parse(
    Object.fromEntries(new URL(req.url).searchParams),
  );
  return (await repo.listFeedback(filter, limit, offset)).map(toView);
}

export async function feedbackImage(req: Request, id: string, imageId: string) {
  await member(req, "admin");
  const images = await repo.findFeedbackImages(z.uuid().parse(id));
  const image = images?.find((item) => item.id === imageId);
  if (!image) throw new Failure(404, "FEEDBACK");
  return inlineImage(image.key, toKeyMime(image.key));
}

export async function changeFeedback(req: Request, id: string) {
  const admin = await member(req, "admin");
  const change = feedbackChangeSchema.parse(await req.json());
  const row = await repo.updateFeedback(id, admin.id, change);
  if (!row) throw new Failure(404, "FEEDBACK");
  noteAdmin(req, change.status);
  return row;
}

export async function removeFeedback(req: Request, id: string) {
  await member(req, "admin");
  const images = await repo.findFeedbackImages(id);
  if (!images) throw new Failure(404, "FEEDBACK");
  await removeObjects(images);
  await repo.deleteFeedback(id);
}
