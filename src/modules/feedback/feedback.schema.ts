import { z } from "zod";
import {
  FEEDBACK_IMAGE_BYTES,
  FEEDBACK_IMAGES,
  FEEDBACK_MAX,
  FEEDBACK_MIN,
  FEEDBACK_NOTE_MAX,
  feedbackKinds,
  feedbackStatuses,
} from "@/lib/feedback";

export const feedbackImageSchema = z
  .object({
    filename: z
      .string()
      .max(200)
      .regex(/\.(png|jpe?g|webp)$/i),
    sizeBytes: z.number().int().positive().max(FEEDBACK_IMAGE_BYTES),
  })
  .strict();

export const feedbackSchema = z
  .object({
    kind: z.enum(feedbackKinds),
    message: z.string().trim().min(FEEDBACK_MIN).max(FEEDBACK_MAX),
    /** Chỉ đường dẫn trong web, không có từ khóa tìm kiếm hay địa chỉ ngoài. */
    page: z
      .string()
      .max(200)
      .regex(/^\/(?!\/)[^\s?#\\]*$/)
      .nullable(),
    images: z.array(z.string().min(10).max(2000)).max(FEEDBACK_IMAGES),
  })
  .strict();

export const feedbackListSchema = z.object({
  id: z.uuid().optional(),
  status: z.enum(feedbackStatuses).optional(),
  kind: z.enum(feedbackKinds).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
});

export const feedbackChangeSchema = z
  .object({
    status: z.enum(feedbackStatuses),
    note: z.string().trim().max(FEEDBACK_NOTE_MAX),
  })
  .strict();
