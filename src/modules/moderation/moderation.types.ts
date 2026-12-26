import type { z } from "zod";
import type { reviewSchema } from "./moderation.schema";
export type Review = z.infer<typeof reviewSchema>;
