import { z } from "zod";
import {
  announcementCategories,
  BODY_MAX,
  IMAGE_MAX_BYTES,
  isNoticeLink,
  LINK_LABEL_MAX,
  LINK_URL_MAX,
  MAX_IMAGES,
  MEDIA_ALT_MAX,
  TITLE_MAX,
  VIDEO_MAX_BYTES,
} from "@/lib/notices";

const dateTime = z.iso.datetime({ offset: true });

const alt = z.string().trim().max(MEDIA_ALT_MAX);

export const mediaUploadSchema = z
  .object({
    filename: z
      .string()
      .max(200)
      .regex(/\.(png|jpe?g|webp|mp4|webm)$/i),
    sizeBytes: z.number().int().positive().max(VIDEO_MAX_BYTES),
  })
  .strict()
  .refine(
    ({ filename, sizeBytes }) =>
      /\.(mp4|webm)$/i.test(filename) || sizeBytes <= IMAGE_MAX_BYTES,
  );

export const announcementSchema = z
  .object({
    title: z.string().trim().min(1).max(TITLE_MAX),
    body: z.string().trim().min(1).max(BODY_MAX),
    category: z.enum(announcementCategories),
    isPinned: z.boolean(),
    link: z
      .object({
        label: z.string().trim().min(1).max(LINK_LABEL_MAX),
        url: z.string().trim().max(LINK_URL_MAX).refine(isNoticeLink),
      })
      .nullable(),
    /** Theo thứ tự hiện ra. Có `id` là giữ mục đang có, có `ticket` là mục mới. */
    media: z
      .array(
        z.union([
          z.object({ id: z.uuid(), alt }).strict(),
          z.object({ ticket: z.string().min(10).max(2000), alt }).strict(),
        ]),
      )
      .max(MAX_IMAGES),
    /** "now" lấy giờ máy chủ, null là để nháp. */
    publishedAt: z.union([z.literal("now"), dateTime]).nullable(),
    expiresAt: dateTime.nullable(),
  })
  .strict()
  .refine(({ publishedAt, expiresAt }) => {
    if (publishedAt === null || expiresAt === null) return true;
    const start =
      publishedAt === "now" ? Date.now() : new Date(publishedAt).getTime();
    return new Date(expiresAt).getTime() > start;
  });
export type AnnouncementInput = z.infer<typeof announcementSchema>;

export const seenSchema = z.object({ seenAt: dateTime }).strict();
