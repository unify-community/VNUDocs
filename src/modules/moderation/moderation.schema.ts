import { z } from "zod";
export const reviewSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("hidden"),
    reason: z.string().trim().min(1).max(500),
  }),
  z.object({ status: z.literal("published") }),
  z.object({
    status: z.literal("rejected"),
    reason: z.string().trim().min(1).max(500),
  }),
]);
