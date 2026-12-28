import { z } from "zod";
const field = z.string().trim().min(1).max(100);

export const onboardingSchema = z.object({
  school: z.enum(["UET", "HUS", "USSH", "OTHER"]),
  nickname: field,
  faculty: field,
  cohort: field,
  terms: z.literal(true),
  privacy: z.literal(true),
  showOnLeaderboard: z.boolean().optional(),
});
export const avatarUploadSchema = z.object({
  filename: z
    .string()
    .max(255)
    .regex(/^.+\.(png|jpg|jpeg|webp)$/i),
  sizeBytes: z
    .int()
    .min(1)
    .max(5 * 1024 * 1024),
});
export const avatarConfirmSchema = z.object({
  ticket: z.string().min(10).max(2000),
});
export const deleteAccountSchema = z.object({
  documents: z.enum(["delete", "anonymize"]),
});
