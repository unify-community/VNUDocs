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
