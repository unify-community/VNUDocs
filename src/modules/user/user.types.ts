import type { z } from "zod";
import type { onboardingSchema, profilePatchSchema } from "./user.schema";
export type Onboarding = z.infer<typeof onboardingSchema>;
export type ProfilePatch = z.infer<typeof profilePatchSchema>;
/** "reader" là đã đồng ý điều khoản, kể cả khi tài khoản đang bị khóa. */
export type Access = "profile" | "reader" | "active" | "admin";
