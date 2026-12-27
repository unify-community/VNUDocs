import type { z } from "zod";
import type { onboardingSchema } from "./user.schema";
export type Onboarding = z.infer<typeof onboardingSchema>;
export type Access = "profile" | "active" | "admin";
