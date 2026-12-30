import { z } from "zod";
import { AVATAR_MAX_BYTES } from "@/lib/avatar-crop";
import { isFacultyOf } from "@/lib/faculties";
import { schools } from "@/lib/labels";
import { getNicknameError } from "@/lib/profile";
const field = z.string().trim().min(1).max(100);

const profileSchema = z.object({
  school: z.enum(schools).exclude(["VNU"]),
  // Cùng quy tắc với biểu mẫu hồ sơ.
  nickname: z
    .string()
    .trim()
    .normalize("NFC")
    .refine((value) => getNicknameError(value) === undefined),
  faculty: field,
  cohort: field,
  terms: z.literal(true),
  privacy: z.literal(true),
  showOnLeaderboard: z.boolean().optional(),
});
export const onboardingSchema = profileSchema.refine(
  ({ school, faculty }) => isFacultyOf(school, faculty),
  { path: ["faculty"] },
);
/** Sửa hồ sơ: gửi trường nào thì đổi trường đó. */
export const profilePatchSchema = profileSchema
  .pick({
    school: true,
    faculty: true,
    cohort: true,
    nickname: true,
    showOnLeaderboard: true,
  })
  .partial()
  .strict()
  .refine((patch) => Object.values(patch).some((value) => value !== undefined));
export const avatarUploadSchema = z.object({
  filename: z
    .string()
    .max(255)
    .regex(/^.+\.(png|jpg|jpeg|webp)$/i),
  sizeBytes: z.int().min(1).max(AVATAR_MAX_BYTES),
});
export const avatarConfirmSchema = z.object({
  ticket: z.string().min(10).max(2000),
});
export const deleteAccountSchema = z.object({
  documents: z.enum(["delete", "anonymize"]),
});
